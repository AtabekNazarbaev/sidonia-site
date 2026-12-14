// Панель мастера: вход по коду из Telegram, записи, график.
import { Hono } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Env, AppVars } from "./env";
import { normalizePhone, randomCode, safeEqual, sha256, sign, verify } from "./crypto";
import { notifyStaffCancelled, sendLoginCode } from "./telegram";
import { isValidDate, localDate, localMinutes, minToHhmm, toInstant, addDays } from "./time";

type C = { Bindings: Env; Variables: AppVars };
const COOKIE = "salon_session";
const SESSION_DAYS = 30;

export const admin = new Hono<C>();

// ---------- вход ----------

/** Мастер по личной ссылке (slug) или по номеру телефона */
async function findStaff(sql: any, body: { slug?: string; phone?: string }) {
  const slug = String(body.slug ?? "").toLowerCase();
  if (/^[a-z0-9-]{2,40}$/.test(slug)) {
    const [st] = await sql`select id, tg_chat_id, is_owner from staff where slug = ${slug} and is_active`;
    return st ?? null;
  }
  const phone = normalizePhone(body.phone ?? "");
  if (!phone) return undefined;   // ни ссылки, ни нормального номера
  const [st] = await sql`select id, tg_chat_id, is_owner from staff where phone = ${phone} and is_active`;
  return st ?? null;
}

admin.post("/login/request", async (c) => {
  const sql = c.get("sql");
  const body = await c.req.json<{ phone?: string; slug?: string }>().catch(() => ({}));
  const st = await findStaff(sql, body);
  if (st === undefined) return c.json({ error: "bad_phone" }, 400);
  if (!st) return c.json({ error: "not_found" }, 404);
  if (!st.tg_chat_id) return c.json({ error: "not_linked", bot: c.env.TELEGRAM_BOT_USERNAME }, 409);

  const [recent] = await sql`select 1 from staff_login_codes
                             where staff_id = ${st.id} and expires_at > now() + interval '4 minutes'`;
  if (recent) return c.json({ error: "too_often" }, 429);

  const code = randomCode();
  const hash = await sha256(code + "|" + c.env.SESSION_SECRET);
  await sql`insert into staff_login_codes (staff_id, code_hash, expires_at, attempts)
            values (${st.id}, ${hash}, now() + interval '5 minutes', 0)
            on conflict (staff_id) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0`;
  await sendLoginCode(c.env, st.tg_chat_id, code);
  return c.json({ ok: true });
});

admin.post("/login/verify", async (c) => {
  const sql = c.get("sql");
  const body = await c.req.json<{ phone?: string; slug?: string; code?: string }>().catch(() => ({} as { phone?: string; slug?: string; code?: string }));
  const code = String(body.code ?? "").replace(/\D/g, "");
  const st = await findStaff(sql, body);
  if (!st || code.length !== 6) return c.json({ error: "bad_code" }, 400);

  const [row] = await sql`
    update staff_login_codes set attempts = attempts + 1
    where staff_id = ${st.id}
    returning staff_id, code_hash, expires_at, attempts`;
  if (!row || (row.expires_at as Date) < new Date() || row.attempts > 5) return c.json({ error: "bad_code" }, 400);
  const hash = await sha256(code + "|" + c.env.SESSION_SECRET);
  if (!safeEqual(hash, row.code_hash)) return c.json({ error: "bad_code" }, 400);

  await sql`delete from staff_login_codes where staff_id = ${row.staff_id}`;
  const exp = Date.now() + SESSION_DAYS * 86_400_000;
  const token = await sign({ sid: row.staff_id, exp }, c.env.SESSION_SECRET);
  setCookie(c, COOKIE, token, {
    httpOnly: true, sameSite: "Lax", path: "/api",
    secure: c.env.PUBLIC_SITE_URL.startsWith("https://"), maxAge: SESSION_DAYS * 86_400,
  });
  return c.json({ ok: true });
});

admin.post("/logout", (c) => {
  deleteCookie(c, COOKIE, { path: "/api" });
  return c.json({ ok: true });
});

// ---------- всё ниже только для вошедших ----------

admin.use("*", async (c, next) => {
  const p = c.req.path;
  if (p.endsWith("/login/request") || p.endsWith("/login/verify") || p.endsWith("/logout")) return next();
  const s = await verify<{ sid: number; exp: number }>(getCookie(c, COOKIE), c.env.SESSION_SECRET);
  if (!s || s.exp < Date.now()) return c.json({ error: "unauthorized" }, 401);
  const [st] = await c.get("sql")`select id, is_owner from staff where id = ${s.sid} and is_active`;
  if (!st) return c.json({ error: "unauthorized" }, 401);
  c.set("staff", { id: st.id, isOwner: st.is_owner });
  return next();
});

/** Мастер видит только себя; владелец может выбрать любого мастера (или всех: staff_id = 0) */
function targetStaff(c: { get: (k: "staff") => AppVars["staff"] }, requested: unknown): number | null {
  const me = c.get("staff")!;
  const id = Number(requested);
  if (!me.isOwner) return me.id;
  if (requested === undefined || requested === "" || Number.isNaN(id)) return me.id;
  return id;  // 0 = все мастера
}

admin.get("/me", async (c) => {
  const sql = c.get("sql");
  const me = c.get("staff")!;
  const [st] = await sql`select id, name, title_ru, is_owner, category_id, slug from staff where id = ${me.id}`;
  const staff = me.isOwner
    ? await sql`select id, name, title_ru from staff where is_active and not is_owner order by category_id, sort`
    : [];
  return c.json({ me: st, staff });
});

admin.get("/appointments", async (c) => {
  const sql = c.get("sql");
  const staffId = targetStaff(c, c.req.query("staff_id"));
  const from = c.req.query("from");
  const days = Math.min(Math.max(Number(c.req.query("days") ?? 1), 1), 31);
  if (!isValidDate(from) || staffId === null) return c.json({ error: "bad_request" }, 400);
  const rows = await sql`
    select a.id, a.staff_id, st.name as master, s.name_ru as service, a.starts_at, a.ends_at, a.price,
           a.status, a.attendance_confirmed, a.client_name, c.phone, c.name as client_saved_name
    from appointments a
    join staff st on st.id = a.staff_id join services s on s.id = a.service_id
    left join clients c on c.id = a.client_id
    where a.starts_at >= ${toInstant(from, 0)} and a.starts_at < ${toInstant(addDays(from, days), 0)}
      and a.status in ('confirmed','done','no_show','cancelled')
      and (${staffId} = 0 or a.staff_id = ${staffId})
    order by a.starts_at`;
  return c.json({
    appointments: rows.map((r) => ({
      ...r,
      date: localDate(r.starts_at), time: minToHhmm(localMinutes(r.starts_at)),
      end_time: minToHhmm(localMinutes(r.ends_at)),
    })),
  });
});

admin.post("/appointments/:id/status", async (c) => {
  const sql = c.get("sql");
  const me = c.get("staff")!;
  const id = Number(c.req.param("id"));
  const { status } = await c.req.json<{ status?: string }>().catch(() => ({ status: "" }));
  if (!["cancelled", "done", "no_show", "confirmed"].includes(status ?? "")) return c.json({ error: "bad_status" }, 400);
  const [a] = await sql`
    update appointments set status = ${status!},
      cancelled_at = case when ${status!} = 'cancelled' then now() else null end,
      cancelled_by = case when ${status!} = 'cancelled' then 'staff' else null end
    where id = ${id} and (${me.isOwner} or staff_id = ${me.id})
      and status in ('confirmed','done','no_show')
    returning id`;
  if (!a) return c.json({ error: "not_found" }, 404);
  if (status === "cancelled") await notifyStaffCancelled(c.env, sql, id);
  return c.json({ ok: true });
});

// ---------- график ----------

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

admin.get("/schedule", async (c) => {
  const sql = c.get("sql");
  const staffId = targetStaff(c, c.req.query("staff_id"));
  if (!staffId) return c.json({ error: "choose_staff" }, 400);
  const today = localDate(new Date());
  const week = await sql`select weekday, to_char(start_time,'HH24:MI') as start, to_char(end_time,'HH24:MI') as "end",
               to_char(break_start,'HH24:MI') as break_start, to_char(break_end,'HH24:MI') as break_end
        from work_hours where staff_id = ${staffId} order by weekday`;
  const overrides = await sql`select day::text, is_off, to_char(start_time,'HH24:MI') as start, to_char(end_time,'HH24:MI') as "end"
        from day_overrides where staff_id = ${staffId} and day >= ${today} order by day`;
  return c.json({ staff_id: staffId, week, overrides });
});

interface WeekDay { weekday: number; start: string; end: string; break_start?: string | null; break_end?: string | null }

admin.put("/schedule", async (c) => {
  const sql = c.get("sql");
  const body = await c.req.json<{ staff_id?: number; week?: WeekDay[] }>().catch(() => ({} as { staff_id?: number; week?: WeekDay[] }));
  const staffId = targetStaff(c, body.staff_id);
  if (!staffId || !Array.isArray(body.week)) return c.json({ error: "bad_request" }, 400);
  for (const d of body.week) {
    const okBreak = (!d.break_start && !d.break_end) ||
      (TIME.test(d.break_start ?? "") && TIME.test(d.break_end ?? "") &&
       d.break_start! >= d.start && d.break_end! <= d.end && d.break_end! > d.break_start!);
    if (!(d.weekday >= 1 && d.weekday <= 7 && TIME.test(d.start) && TIME.test(d.end) && d.end > d.start && okBreak)) {
      return c.json({ error: "bad_hours", weekday: d.weekday }, 400);
    }
  }
  await sql.begin(async (tx) => {
    await tx`delete from work_hours where staff_id = ${staffId}`;
    for (const d of body.week!) {
      await tx`insert into work_hours (staff_id, weekday, start_time, end_time, break_start, break_end)
               values (${staffId}, ${d.weekday}, ${d.start}, ${d.end}, ${d.break_start || null}, ${d.break_end || null})`;
    }
  });
  return c.json({ ok: true });
});

admin.put("/overrides", async (c) => {
  const sql = c.get("sql");
  const b = await c.req.json<{ staff_id?: number; day?: string; is_off?: boolean; start?: string; end?: string; force?: boolean }>()
    .catch(() => ({} as Record<string, never>));
  const staffId = targetStaff(c, b.staff_id);
  if (!staffId || !isValidDate(b.day)) return c.json({ error: "bad_request" }, 400);
  if (!b.is_off && !(TIME.test(b.start ?? "") && TIME.test(b.end ?? "") && b.end! > b.start!)) {
    return c.json({ error: "bad_hours" }, 400);
  }
  // Предупреждаем, если на этот день уже есть записи вне новых часов
  const rows = await sql`
    select starts_at, ends_at from appointments
    where staff_id = ${staffId} and status = 'confirmed'
      and starts_at >= ${toInstant(b.day, 0)} and starts_at < ${toInstant(addDays(b.day, 1), 0)}`;
  const conflicts = rows.filter((r) => {
    if (b.is_off) return true;
    const s = minToHhmm(localMinutes(r.starts_at));
    const e = minToHhmm(localMinutes(r.ends_at));
    return s < b.start! || e > b.end!;
  }).length;
  if (conflicts && !b.force) return c.json({ error: "has_appointments", conflicts }, 409);

  await sql`insert into day_overrides (staff_id, day, is_off, start_time, end_time)
            values (${staffId}, ${b.day}, ${!!b.is_off}, ${b.is_off ? null : b.start!}, ${b.is_off ? null : b.end!})
            on conflict (staff_id, day) do update set is_off = excluded.is_off,
              start_time = excluded.start_time, end_time = excluded.end_time`;
  return c.json({ ok: true, conflicts });
});

admin.delete("/overrides", async (c) => {
  const sql = c.get("sql");
  const staffId = targetStaff(c, c.req.query("staff_id"));
  const day = c.req.query("day");
  if (!staffId || !isValidDate(day)) return c.json({ error: "bad_request" }, 400);
  await sql`delete from day_overrides where staff_id = ${staffId} and day = ${day}`;
  return c.json({ ok: true });
});
