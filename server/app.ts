// HTTP API (Hono). Один и тот же код работает в Cloudflare Pages Functions и в Node (для разработки).
import { Hono } from "hono";
import postgres from "postgres";
import type { Env, AppVars } from "./env";
import { asLang } from "./env";
import { availability, bookingStatus, BookingError, catalog, createBooking, getOffer, verifyTurnstile } from "./booking";
import { handleUpdate, sendReminders } from "./telegram";
import { admin } from "./admin";
import { isValidDate, localDate } from "./time";
import { safeEqual } from "./crypto";

type C = { Bindings: Env; Variables: AppVars };

export function createApp() {
  const app = new Hono<C>().basePath("/api");

  // Подключение к базе на время одного запроса
  app.use("*", async (c, next) => {
    const sql = postgres(c.env.DATABASE_URL, {
      prepare: false, max: 1, idle_timeout: 5, connect_timeout: 10,
      // bigint (id записей, Telegram id) → обычное число: все значения меньше 2^53
      types: { bigint: { to: 20, from: [20], parse: (x: string) => Number(x), serialize: (x: number) => String(x) } },
    });
    c.set("sql", sql);
    try {
      await next();
    } finally {
      const done = sql.end({ timeout: 2 });
      try { c.executionCtx.waitUntil(done); } catch { await done; }
    }
  });

  // Защита от подделки запросов для изменяющих методов: только JSON и только со своего сайта
  app.use("*", async (c, next) => {
    if (["POST", "PUT", "DELETE"].includes(c.req.method) && !c.req.path.startsWith("/api/telegram") && !c.req.path.startsWith("/api/cron")) {
      const origin = c.req.header("origin");
      if (origin && c.env.PUBLIC_SITE_URL && origin !== new URL(c.env.PUBLIC_SITE_URL).origin) {
        return c.json({ error: "bad_origin" }, 403);
      }
      if (c.req.method !== "DELETE" && !(c.req.header("content-type") ?? "").includes("application/json")) {
        return c.json({ error: "json_required" }, 415);
      }
    }
    return next();
  });

  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: "server_error" }, 500);
  });

  // Проверка настройки: показывает только «есть / нет», сами ключи не раскрывает
  app.get("/health", async (c) => {
    let db = "ok";
    try { await c.get("sql")`select 1`; } catch (e: any) { db = "error: " + String(e?.code ?? e?.message ?? e).slice(0, 80); }
    const has = (v?: string) => !!v && v.length > 0;
    return c.json({
      db,
      TELEGRAM_BOT_TOKEN: has(c.env.TELEGRAM_BOT_TOKEN),
      TELEGRAM_BOT_USERNAME: c.env.TELEGRAM_BOT_USERNAME ?? null,
      TELEGRAM_WEBHOOK_SECRET: has(c.env.TELEGRAM_WEBHOOK_SECRET),
      SESSION_SECRET: has(c.env.SESSION_SECRET),
      CRON_SECRET: has(c.env.CRON_SECRET),
      PUBLIC_SITE_URL: c.env.PUBLIC_SITE_URL ?? null,
    });
  });

  // Карточка мастера для страницы входа /master/<slug>
  app.get("/staff/:slug", async (c) => {
    const slug = c.req.param("slug").toLowerCase();
    if (!/^[a-z0-9-]{2,40}$/.test(slug)) return c.json({ error: "not_found" }, 404);
    const [st] = await c.get("sql")`
      select name, title_ru, photo_url, is_owner, tg_chat_id is not null as linked
      from staff where slug = ${slug} and is_active`;
    return st ? c.json(st) : c.json({ error: "not_found" }, 404);
  });

  app.get("/catalog", async (c) => c.json(await catalog(c.get("sql"))));

  app.get("/availability", async (c) => {
    const sql = c.get("sql");
    const staffId = Number(c.req.query("staff_id"));
    const serviceId = Number(c.req.query("service_id"));
    const from = c.req.query("from") ?? localDate(new Date());
    const days = Math.min(Math.max(Number(c.req.query("days") ?? 14), 1), 31);
    if (!Number.isInteger(staffId) || !Number.isInteger(serviceId) || !isValidDate(from)) return c.json({ error: "bad_request" }, 400);
    const offer = await getOffer(sql, staffId, serviceId);
    if (!offer) return c.json({ error: "not_offered" }, 404);
    return c.json({ price: offer.price, duration_min: offer.duration_min, days: await availability(sql, staffId, offer.duration_min, from, days) });
  });

  app.post("/bookings", async (c) => {
    const b = await c.req.json<Record<string, unknown>>().catch(() => ({} as Record<string, unknown>));
    const ip = c.req.header("cf-connecting-ip") ?? c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
    const name = String(b.name ?? "").trim().replace(/\s+/g, " ");
    if (b.consent !== true) return c.json({ error: "consent_required" }, 400);
    if (name.length < 2 || name.length > 60) return c.json({ error: "bad_name" }, 400);
    if (!isValidDate(b.date) || typeof b.time !== "string" || !/^\d{2}:\d{2}$/.test(b.time)) return c.json({ error: "bad_time" }, 400);
    if (!(await verifyTurnstile(c.env, b.turnstile_token, ip))) return c.json({ error: "captcha_failed" }, 400);
    try {
      const r = await createBooking(c.env, c.get("sql"), {
        staff_id: Number(b.staff_id), service_id: Number(b.service_id), date: b.date, time: b.time,
        name, lang: asLang(b.lang), consent: true, ip,
      });
      return c.json(r);
    } catch (e) {
      if (e instanceof BookingError) return c.json({ error: e.code }, e.status as 400);
      throw e;
    }
  });

  app.get("/bookings/:token", async (c) => {
    const r = await bookingStatus(c.get("sql"), c.req.param("token"));
    return r ? c.json(r) : c.json({ error: "not_found" }, 404);
  });

  // Telegram присылает сюда обновления (адрес задаётся через setWebhook, см. README)
  app.post("/telegram", async (c) => {
    const secret = c.req.header("x-telegram-bot-api-secret-token") ?? "";
    if (!safeEqual(secret, c.env.TELEGRAM_WEBHOOK_SECRET)) return c.json({ error: "forbidden" }, 403);
    const update = await c.req.json().catch(() => null);
    if (update) await handleUpdate(c.env, c.get("sql"), update);
    return c.json({ ok: true });
  });

  // Напоминания: Supabase pg_cron вызывает этот адрес каждые 15 минут
  app.post("/cron/reminders", async (c) => {
    const secret = c.req.header("x-cron-secret") ?? "";
    if (!safeEqual(secret, c.env.CRON_SECRET)) return c.json({ error: "forbidden" }, 403);
    const sql = c.get("sql");
    const sent = await sendReminders(c.env, sql);
    // Срок хранения данных (см. политику конфиденциальности): 3 года после визита
    await sql`delete from appointments where starts_at < now() - interval '3 years'`;
    await sql`delete from clients c where created_at < now() - interval '3 years'
              and not exists (select 1 from appointments a where a.client_id = c.id)`;
    return c.json({ ok: true, ...sent });
  });

  app.route("/admin", admin);
  return app;
}
