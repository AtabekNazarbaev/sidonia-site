// Демо-сервер прямо в браузере: те же ответы, что у настоящего API, но на примерных данных.
// Нужен, чтобы показать сайт владельцу до подключения Supabase и Telegram.
import seed from "./data.json";
import { freeSlots, type DayHours, type Interval } from "../../server/slots";
import { addDays, hhmmToMin, isoWeekday, localDate, localMinutes, minToHhmm, toInstant } from "../../server/time";

interface Appt {
  id: number; staff_id: number; service_id: number; client_name: string; phone: string | null;
  starts: number; ends: number; price: number; status: string; token: string; expires: number; attendance: boolean;
}

const db = {
  ...seed,
  work_hours: seed.work_hours.map((w) => ({ ...w })),
  overrides: [] as { staff_id: number; day: string; is_off: boolean; start: string | null; end: string | null }[],
  appts: [] as Appt[],
  session: null as number | null,
};
let nextId = 1;

const offer = (staffId: number, serviceId: number) => {
  const ss = db.staff_services.find((o) => o.staff_id === staffId && o.service_id === serviceId);
  const sv = db.services.find((s) => s.id === serviceId);
  return ss && sv ? { price: ss.price, duration_min: ss.duration_min ?? sv.duration_min } : null;
};

function hoursFor(staffId: number, date: string): DayHours | null {
  const o = db.overrides.find((x) => x.staff_id === staffId && x.day === date);
  if (o) return o.is_off ? null : { start: o.start!, end: o.end! };
  const h = db.work_hours.find((w) => w.staff_id === staffId && w.weekday === isoWeekday(date));
  return h ? { start: h.start, end: h.end, breakStart: h.break_start, breakEnd: h.break_end } : null;
}

const active = (a: Appt) => a.status === "confirmed" || (a.status === "pending" && a.expires > Date.now());

function daySlots(staffId: number, dur: number, date: string) {
  const dayStart = toInstant(date, 0).getTime();
  const busy: Interval[] = db.appts.filter((a) => a.staff_id === staffId && active(a))
    .map((a) => [(a.starts - dayStart) / 60000, (a.ends - dayStart) / 60000] as Interval).filter(([s, e]) => e > 0 && s < 1440);
  const today = localDate(new Date());
  return freeSlots({ hours: hoursFor(staffId, date), busy, durationMin: dur, stepMin: 30, notBeforeMin: date === today ? localMinutes(new Date()) + 30 : 0 }).map(minToHhmm);
}

// Немного занятого времени, чтобы календарь выглядел живым
(function fillSample() {
  const names = ["Тимур", "Малика", "Азиз", "Нодира", "Бекзод", "Гулшат", "Дамир", "Айсулу", "Рустам", "Камила"];
  let r = 7;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const today = localDate(new Date());
  for (let d = 0; d < 10; d++) {
    const date = addDays(today, d);
    for (const st of db.staff.filter((s) => !s.is_owner)) {
      const svcs = db.staff_services.filter((o) => o.staff_id === st.id);
      for (let k = 0; k < 3; k++) {
        if (rnd() < 0.35) continue;
        const o = svcs[Math.floor(rnd() * svcs.length)];
        const dur = offer(st.id, o.service_id)!.duration_min;
        const slots = daySlots(st.id, dur, date);
        if (!slots.length) continue;
        const t = slots[Math.floor(rnd() * slots.length)];
        const starts = toInstant(date, hhmmToMin(t)).getTime();
        db.appts.push({ id: nextId++, staff_id: st.id, service_id: o.service_id, client_name: names[Math.floor(rnd() * names.length)],
          phone: "+99890" + String(1000000 + Math.floor(rnd() * 8999999)), starts, ends: starts + dur * 60000, price: o.price,
          status: "confirmed", token: "", expires: 0, attendance: rnd() < 0.4 });
      }
    }
  }
})();

class MockError extends Error { constructor(public code: string, public status: number, public data: any = {}) { super(code); } }
const fail = (code: string, status = 400, data: any = {}) => { throw new MockError(code, status, data); };

export function demoConfirm(token: string) {
  const a = db.appts.find((x) => x.token === token);
  if (a && a.status === "pending" && a.expires > Date.now()) { a.status = "confirmed"; a.phone = "+998 90 123 45 67"; }
}

export async function mockRequest(method: string, path: string, body: any): Promise<any> {
  await new Promise((r) => setTimeout(r, 160));   // как будто сеть
  const url = new URL(path, "http://demo");
  const q = (k: string) => url.searchParams.get(k);
  const p = url.pathname;

  if (method === "GET" && p === "/catalog") {
    const staff = db.staff.filter((s) => !s.is_owner).sort((a, b) =>
      db.categories.findIndex((c) => c.id === a.category_id) - db.categories.findIndex((c) => c.id === b.category_id) || a.sort - b.sort);
    return {
      categories: db.categories,
      services: db.services.map((s) => ({ ...s, price_from: Math.min(...db.staff_services.filter((o) => o.service_id === s.id).map((o) => o.price)) })),
      staff, offers: db.staff_services.map((o) => ({ ...o, duration_min: offer(o.staff_id, o.service_id)!.duration_min })),
    };
  }
  if (method === "GET" && p === "/availability") {
    const st = Number(q("staff_id")), sv = Number(q("service_id")), days = Number(q("days") ?? 14);
    const o = offer(st, sv); if (!o) fail("not_offered", 404);
    const today = localDate(new Date());
    let d = q("from") ?? today; if (d < today) d = today;
    const out = [];
    for (let i = 0; i < days && d <= addDays(today, 30); i++, d = addDays(d, 1)) out.push({ date: d, slots: daySlots(st, o!.duration_min, d) });
    return { ...o, days: out };
  }
  if (method === "POST" && p === "/bookings") {
    const o = offer(body.staff_id, body.service_id); if (!o) fail("not_offered");
    if (!daySlots(body.staff_id, o!.duration_min, body.date).includes(body.time)) fail("slot_taken", 409);
    const starts = toInstant(body.date, hhmmToMin(body.time)).getTime();
    const token = Math.random().toString(36).slice(2);
    db.appts.push({ id: nextId++, staff_id: body.staff_id, service_id: body.service_id, client_name: body.name, phone: null,
      starts, ends: starts + o!.duration_min * 60000, price: o!.price, status: "pending", token, expires: Date.now() + 600_000, attendance: false });
    return { token, telegram_url: "https://t.me/sidonia_bot?start=" + token, expires_at: new Date(Date.now() + 600_000).toISOString() };
  }
  if (method === "GET" && p.startsWith("/bookings/")) {
    const a = db.appts.find((x) => x.token === p.split("/")[2]); if (!a) fail("not_found", 404);
    return { status: a!.status === "pending" && a!.expires < Date.now() ? "expired" : a!.status };
  }

  if (method === "GET" && p.startsWith("/staff/")) {
    const st = db.staff.find((s) => s.slug === p.split("/")[2]);
    if (!st) fail("not_found", 404);
    return { name: st!.name, title_ru: st!.title_ru, photo_url: st!.photo_url, is_owner: st!.is_owner, linked: true };
  }

  // ---- панель мастера ----
  const byBody = (b: any) => db.staff.find((s) => (b.slug ? s.slug === b.slug : s.phone.replace(/\D/g, "") === String(b.phone).replace(/\D/g, "").replace(/^(?=\d{9}$)/, "998")));
  if (p === "/admin/login/request") {
    const st = byBody(body);
    if (!st) fail("not_found", 404);
    return { ok: true, demo_code: "123456" };
  }
  if (p === "/admin/login/verify") {
    const st = byBody(body);
    if (!st || body.code !== "123456") fail("bad_code");
    db.session = st!.id; return { ok: true };
  }
  if (p === "/admin/logout") { db.session = null; return { ok: true }; }
  const me = db.staff.find((s) => s.id === db.session);
  if (!me) fail("unauthorized", 401);
  const target = (v: any) => (me!.is_owner ? (v === null || v === undefined || v === "" ? me!.id : Number(v)) : me!.id);

  if (p === "/admin/me") return { me, staff: me!.is_owner ? db.staff.filter((s) => !s.is_owner) : [] };
  if (method === "GET" && p === "/admin/appointments") {
    const st = target(q("staff_id")); const from = toInstant(q("from")!, 0).getTime(); const to = from + Number(q("days") ?? 1) * 86_400_000;
    return {
      appointments: db.appts.filter((a) => a.starts >= from && a.starts < to && a.status !== "pending" && a.status !== "expired" && (st === 0 || a.staff_id === st))
        .sort((a, b) => a.starts - b.starts).map((a) => ({
          id: a.id, staff_id: a.staff_id, master: db.staff.find((s) => s.id === a.staff_id)!.name,
          service: db.services.find((s) => s.id === a.service_id)!.name_ru, price: a.price, status: a.status,
          attendance_confirmed: a.attendance, client_name: a.client_name, phone: a.phone,
          time: minToHhmm(localMinutes(new Date(a.starts))), end_time: minToHhmm(localMinutes(new Date(a.ends))),
        })),
    };
  }
  if (p.startsWith("/admin/appointments/")) {
    const a = db.appts.find((x) => x.id === Number(p.split("/")[3]) && (me!.is_owner || x.staff_id === me!.id));
    if (!a) fail("not_found", 404); a!.status = body.status; return { ok: true };
  }
  if (method === "GET" && p === "/admin/schedule") {
    const st = target(q("staff_id"));
    return { staff_id: st, week: db.work_hours.filter((w) => w.staff_id === st), overrides: db.overrides.filter((o) => o.staff_id === st && o.day >= localDate(new Date())) };
  }
  if (method === "PUT" && p === "/admin/schedule") {
    const st = target(body.staff_id);
    db.work_hours = db.work_hours.filter((w) => w.staff_id !== st).concat(body.week.map((w: any) => ({ ...w, staff_id: st })));
    return { ok: true };
  }
  if (method === "PUT" && p === "/admin/overrides") {
    const st = target(body.staff_id);
    const from = toInstant(body.day, 0).getTime();
    const n = db.appts.filter((a) => a.staff_id === st && a.status === "confirmed" && a.starts >= from && a.starts < from + 86_400_000).length;
    if (n && body.is_off && !body.force) fail("has_appointments", 409, { conflicts: n });
    db.overrides = db.overrides.filter((o) => !(o.staff_id === st && o.day === body.day));
    db.overrides.push({ staff_id: st, day: body.day, is_off: !!body.is_off, start: body.is_off ? null : body.start, end: body.is_off ? null : body.end });
    return { ok: true };
  }
  if (method === "DELETE" && p === "/admin/overrides") {
    const st = target(q("staff_id")); db.overrides = db.overrides.filter((o) => !(o.staff_id === st && o.day === q("day"))); return { ok: true };
  }
  fail("not_found", 404);
}
