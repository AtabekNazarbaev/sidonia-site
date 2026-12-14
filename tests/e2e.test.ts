// Сквозной тест на настоящей PostgreSQL и поддельном Telegram API.
// Запуск: TEST_DATABASE_URL=postgres://... npx vitest run tests/e2e.test.ts
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, type Server } from "node:http";
import { readFileSync } from "node:fs";
import postgres from "postgres";
import { createApp } from "../server/app";
import type { Env } from "../server/env";

const DB = process.env.TEST_DATABASE_URL;
const d = DB ? describe : describe.skip;

type Sent = { method: string; body: any };
const sent: Sent[] = [];
let tgServer: Server;
let env: Env;
const app = createApp();
let admin: postgres.Sql;

const SITE = "https://salon.example";
const call = (path: string, init: RequestInit & { json?: unknown } = {}) => {
  const headers = new Headers(init.headers);
  if (init.json !== undefined) { headers.set("content-type", "application/json"); headers.set("origin", SITE); }
  return app.fetch(new Request("http://x/api" + path, { ...init, headers, body: init.json !== undefined ? JSON.stringify(init.json) : init.body }), env);
};
const hook = (update: unknown, secret = "wh") =>
  app.fetch(new Request("http://x/api/telegram", {
    method: "POST", headers: { "content-type": "application/json", "x-telegram-bot-api-secret-token": secret },
    body: JSON.stringify(update),
  }), env);
const msg = (userId: number, text: string) => ({ message: { chat: { id: userId, type: "private" }, from: { id: userId }, text } });
const contact = (userId: number, phone: string, ownerId = userId) =>
  ({ message: { chat: { id: userId, type: "private" }, from: { id: userId }, contact: { phone_number: phone, user_id: ownerId } } });
const lastTo = (chat: number) => [...sent].reverse().find((s) => s.body.chat_id === chat);

d("сквозной сценарий записи", () => {
  beforeAll(async () => {
    admin = postgres(DB!, { max: 1, onnotice: () => {} });
    await admin.unsafe("drop schema public cascade; create schema public;");
    await admin.unsafe(readFileSync("db/schema.sql", "utf8"));
    await admin.unsafe(readFileSync("db/seed.sql", "utf8"));
    tgServer = createServer((req, res) => {
      let data = "";
      req.on("data", (c) => (data += c));
      req.on("end", () => {
        sent.push({ method: req.url!.split("/").pop()!, body: JSON.parse(data || "{}") });
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify({ ok: true, result: {} }));
      });
    }).listen(0);
    await new Promise((r) => tgServer.once("listening", r));
    const port = (tgServer.address() as any).port;
    env = {
      DATABASE_URL: DB!, TELEGRAM_BOT_TOKEN: "t", TELEGRAM_BOT_USERNAME: "salon_bot",
      TELEGRAM_WEBHOOK_SECRET: "wh", SESSION_SECRET: "s".repeat(32), CRON_SECRET: "cron",
      PUBLIC_SITE_URL: SITE, SALON_NAME: "Test", TELEGRAM_API_BASE: `http://127.0.0.1:${port}`,
    };
  });
  afterAll(async () => { tgServer?.close(); await admin?.end(); });

  let date = "", time = "", token = "";

  it("каталог: 3 барбера и 5 женских мастеров, у топ-мастера цена выше", async () => {
    const r = await (await call("/catalog")).json() as any;
    expect(r.staff.filter((s: any) => s.category_id === "men")).toHaveLength(3);
    expect(r.staff.filter((s: any) => s.category_id !== "men")).toHaveLength(5);
    const price = (staff: number, svc: number) => r.offers.find((o: any) => o.staff_id === staff && o.service_id === svc).price;
    expect(price(1, 1)).toBeGreaterThan(price(2, 1));
  });

  it("свободные окошки: выходной пустой, будни с окошками", async () => {
    const r = await (await call("/availability?staff_id=1&service_id=1&days=14")).json() as any;
    expect(r.duration_min).toBe(60);
    expect(r.days).toHaveLength(14);
    const mondays = r.days.filter((x: any) => new Date(x.date + "T00:00:00Z").getUTCDay() === 1);
    expect(mondays.every((x: any) => x.slots.length === 0)).toBe(true);   // у Азамата выходной в понедельник
    const day = r.days.find((x: any) => x.slots.includes("10:00") && x.date > r.days[0].date);
    date = day.date; time = "10:00";
    expect(day.slots).not.toContain("13:15");   // через перерыв 14:00 нельзя
  });

  it("без согласия на обработку данных записи нет", async () => {
    const r = await call("/bookings", { method: "POST", json: { staff_id: 1, service_id: 1, date, time, name: "Тимур", consent: false } });
    expect(r.status).toBe(400);
  });

  it("создаёт бронь и держит время, повторно это же время занять нельзя", async () => {
    const r = await call("/bookings", { method: "POST", json: { staff_id: 1, service_id: 1, date, time, name: "Тимур", lang: "ru", consent: true } });
    expect(r.status).toBe(200);
    const j = await r.json() as any;
    token = j.token;
    expect(j.telegram_url).toBe(`https://t.me/salon_bot?start=${token}`);
    const again = await call("/bookings", { method: "POST", json: { staff_id: 1, service_id: 1, date, time, name: "Другой", consent: true } });
    expect(again.status).toBe(409);
    const av = await (await call(`/availability?staff_id=1&service_id=1&from=${date}&days=1`)).json() as any;
    expect(av.days[0].slots).not.toContain("10:00");
    expect(av.days[0].slots).not.toContain("10:45");   // пересекалось бы с 10:00–11:00
    expect(av.days[0].slots).toContain("11:00");
  });

  it("база сама не даёт записать двоих на одно время (даже в обход сайта)", async () => {
    const [a] = await admin`select starts_at, ends_at from appointments where token = ${token}`;
    await expect(admin`insert into appointments (staff_id, service_id, client_name, starts_at, ends_at, price, status, consent_at)
      values (1, 1, 'x', ${a.starts_at}, ${a.ends_at}, 1, 'confirmed', now())`).rejects.toThrow(/no_double_booking/);
  });

  it("подделанный webhook отклоняется", async () => {
    expect((await hook(msg(111, "/start " + token), "wrong")).status).toBe(403);
  });

  it("бот просит номер, чужой контакт не принимает, свой — подтверждает запись", async () => {
    await hook(msg(111, "/start " + token));
    expect(lastTo(111)!.body.reply_markup.keyboard[0][0].request_contact).toBe(true);

    await hook(contact(111, "+998 91 555 44 33", 999));
    expect(lastTo(111)!.body.text).toMatch(/свой номер/);
    expect((await (await call("/bookings/" + token)).json() as any).status).toBe("pending");

    await hook(contact(111, "998915554433"));
    const conf = lastTo(111)!.body;
    expect(conf.text).toMatch(/Вы записаны/);
    expect(conf.text).toMatch(/Азамат/);
    expect(conf.text).toMatch(/85 000 сум/);
    const st = await (await call("/bookings/" + token)).json() as any;
    expect(st.status).toBe("confirmed");
    const [cl] = await admin`select phone, tg_user_id from clients`;
    expect(cl.phone).toBe("+998915554433");
  });

  it("повторный клиент подтверждается сразу, без отправки номера; каракалпакский язык", async () => {
    const r = await (await call("/bookings", { method: "POST", json: { staff_id: 7, service_id: 14, date, time: "15:00", name: "Тимур", lang: "kaa", consent: true } })).json() as any;
    await hook(msg(111, "/start " + r.token));
    const m = lastTo(111)!.body;
    expect(m.text).toMatch(/Siz jazıldıńız/);
    expect((await (await call("/bookings/" + r.token)).json() as any).status).toBe("confirmed");
  });

  it("клиент отменяет запись кнопкой, время освобождается", async () => {
    const [a] = await admin`select id from appointments where service_id = 14`;
    await hook({ callback_query: { id: "q1", from: { id: 111 }, data: `c:${a.id}`, message: { chat: { id: 111 }, message_id: 5 } } });
    const [row] = await admin`select status, cancelled_by from appointments where id = ${a.id}`;
    expect(row).toMatchObject({ status: "cancelled", cancelled_by: "client" });
    // чужой пользователь не может отменить чужую запись
    const [b] = await admin`select id from appointments where token = ${token}`;
    await hook({ callback_query: { id: "q2", from: { id: 222 }, data: `c:${b.id}` } });
    expect((await admin`select status from appointments where id = ${b.id}`)[0].status).toBe("confirmed");
  });

  it("неподтверждённая бронь сгорает через 10 минут", async () => {
    const days = (await (await call("/availability?staff_id=2&service_id=2&days=14")).json() as any).days;
    const day2 = days.find((x: any) => x.slots.includes("12:00")).date;
    const r = await (await call("/bookings", { method: "POST", json: { staff_id: 2, service_id: 2, date: day2, time: "12:00", name: "Олег", consent: true } })).json() as any;
    await admin`update appointments set pending_expires_at = now() - interval '1 minute' where token = ${r.token}`;
    await hook(msg(333, "/start " + r.token));
    expect(lastTo(333)!.body.text).toMatch(/Ссылка устарела/);
    const av = await (await call(`/availability?staff_id=2&service_id=2&from=${day2}&days=1`)).json() as any;
    expect(av.days[0].slots).toContain("12:00");
  });

  it("напоминания за сутки и за 2 часа уходят по одному разу", async () => {
    const [cl] = await admin`select id from clients`;
    await admin`insert into appointments (staff_id, service_id, client_id, client_name, starts_at, ends_at, price, status, consent_at, lang)
      values (3, 2, ${cl.id}, 'Тимур', now() + interval '20 hours', now() + interval '20 hours 30 minutes', 40000, 'confirmed', now(), 'ru'),
             (3, 2, ${cl.id}, 'Тимур', now() + interval '90 minutes', now() + interval '120 minutes', 40000, 'confirmed', now(), 'ru')`;
    const bad = await app.fetch(new Request("http://x/api/cron/reminders", { method: "POST", headers: { "x-cron-secret": "no" } }), env);
    expect(bad.status).toBe(403);
    const cron = async () => (await (await app.fetch(new Request("http://x/api/cron/reminders", { method: "POST", headers: { "x-cron-secret": "cron" } }), env)).json()) as any;
    expect(await cron()).toMatchObject({ day: 1, soon: 1 });
    expect(await cron()).toMatchObject({ day: 0, soon: 0 });
    const texts = sent.filter((s) => s.body.chat_id === 111).map((s) => s.body.text);
    expect(texts.some((t) => /завтра у вас запись/.test(t))).toBe(true);
    expect(texts.some((t) => /Через 2 часа/.test(t))).toBe(true);
  });

  let cookie = "";
  it("мастер подключает Telegram и входит в панель по коду", async () => {
    const notLinked = await call("/admin/login/request", { method: "POST", json: { phone: "+998900000001" } });
    expect(notLinked.status).toBe(409);
    await hook(contact(501, "+998900000001"));
    expect(lastTo(501)!.body.text).toMatch(/Азамат/);

    expect((await call("/admin/login/request", { method: "POST", json: { phone: "90 000 00 01" } })).status).toBe(200);
    const code = lastTo(501)!.body.text.match(/(\d{6})/)![1];
    const wrong = await call("/admin/login/verify", { method: "POST", json: { phone: "+998900000001", code: code === "000000" ? "111111" : "000000" } });
    expect(wrong.status).toBe(400);
    const ok = await call("/admin/login/verify", { method: "POST", json: { phone: "+998900000001", code } });
    expect(ok.status).toBe(200);
    cookie = ok.headers.get("set-cookie")!.split(";")[0];
    expect((await call("/admin/me")).status).toBe(401);
    const me = await (await call("/admin/me", { headers: { cookie } })).json() as any;
    expect(me.me.name).toBe("Азамат");
  });

  it("вход по личной ссылке /master/<slug>: карточка мастера и код без номера телефона", async () => {
    const card = await (await call("/staff/azamat")).json() as any;
    expect(card).toMatchObject({ name: "Азамат", linked: true });
    expect((await call("/staff/nobody")).status).toBe(404);
    const notLinked = await (await call("/staff/gulnara")).json() as any;
    expect(notLinked.linked).toBe(false);
    await admin`delete from staff_login_codes`;
    expect((await call("/admin/login/request", { method: "POST", json: { slug: "azamat" } })).status).toBe(200);
    const code = lastTo(501)!.body.text.match(/(\d{6})/)![1];
    expect((await call("/admin/login/verify", { method: "POST", json: { slug: "bakhtiyar", code } })).status).toBe(400);
    const ok = await call("/admin/login/verify", { method: "POST", json: { slug: "azamat", code } });
    expect(ok.status).toBe(200);
    cookie = ok.headers.get("set-cookie")!.split(";")[0];
  });

  it("мастер видит свои записи с телефоном клиента и не видит чужие", async () => {
    const r = await (await call(`/admin/appointments?from=${date}&days=1&staff_id=7`, { headers: { cookie } })).json() as any;
    expect(r.appointments.every((a: any) => a.staff_id === 1)).toBe(true);   // параметр staff_id мастеру не помогает
    const mine = r.appointments.find((a: any) => a.time === "10:00");
    expect(mine).toMatchObject({ phone: "+998915554433", client_name: "Тимур", status: "confirmed" });
  });

  it("мастер меняет график, выходной на день с записью требует подтверждения", async () => {
    const week = [1, 2, 3, 4, 5, 6].map((w) => ({ weekday: w, start: "11:00", end: "21:00", break_start: "15:00", break_end: "16:00" }));
    expect((await call("/admin/schedule", { method: "PUT", headers: { cookie }, json: { week } })).status).toBe(200);
    const sch = await (await call("/admin/schedule", { headers: { cookie } })).json() as any;
    expect(sch.week).toHaveLength(6);
    expect(sch.week[0]).toMatchObject({ start: "11:00", end: "21:00" });
    const off = await call("/admin/overrides", { method: "PUT", headers: { cookie }, json: { day: date, is_off: true } });
    expect(off.status).toBe(409);
    const forced = await call("/admin/overrides", { method: "PUT", headers: { cookie }, json: { day: date, is_off: true, force: true } });
    expect(forced.status).toBe(200);
    const av = await (await call(`/availability?staff_id=1&service_id=1&from=${date}&days=1`)).json() as any;
    expect(av.days[0].slots).toEqual([]);
  });

  it("мастер отменяет запись — клиенту приходит сообщение", async () => {
    const r = await (await call(`/admin/appointments?from=${date}&days=1`, { headers: { cookie } })).json() as any;
    const a = r.appointments.find((x: any) => x.status === "confirmed");
    expect((await call(`/admin/appointments/${a.id}/status`, { method: "POST", headers: { cookie }, json: { status: "cancelled" } })).status).toBe(200);
    expect(lastTo(111)!.body.text).toMatch(/мастер отменил/);
  });

  it("запрос с чужого сайта отклоняется", async () => {
    const r = await app.fetch(new Request("http://x/api/bookings", {
      method: "POST", headers: { "content-type": "application/json", origin: "https://evil.example" }, body: "{}",
    }), env);
    expect(r.status).toBe(403);
  });
});
