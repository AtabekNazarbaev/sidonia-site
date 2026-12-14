// Telegram-бот: подтверждение номера, подтверждение записи, отмена, напоминания, привязка мастеров.
import type { Env, Sql, Lang } from "./env";
import { asLang } from "./env";
import { details, t } from "./text";
import { normalizePhone } from "./crypto";

export async function tg(env: Env, method: string, body: Record<string, unknown>) {
  const base = env.TELEGRAM_API_BASE || "https://api.telegram.org";
  const r = await fetch(`${base}/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = (await r.json().catch(() => ({}))) as { ok?: boolean; description?: string };
  if (!j.ok) console.error("telegram", method, j.description);
  return j;
}

const send = (env: Env, chatId: number, text: string, extra: Record<string, unknown> = {}) =>
  tg(env, "sendMessage", { chat_id: chatId, text, disable_web_page_preview: true, ...extra });

const contactKeyboard = (lang: Lang) => ({
  keyboard: [[{ text: t(lang, "shareBtn"), request_contact: true }]],
  resize_keyboard: true,
  one_time_keyboard: true,
});

const apptButtons = (lang: Lang, id: number, withCome = false) => ({
  inline_keyboard: [[
    ...(withCome ? [{ text: t(lang, "comeBtn"), callback_data: `a:${id}` }] : []),
    { text: t(lang, "cancelBtn"), callback_data: `c:${id}` },
  ]],
});

const APPT_VIEW = (sql: Sql) => sql`
  a.id, a.starts_at, a.price, a.lang, a.status, st.name as master, s.name_ru as service_ru, s.name_kaa as service_kaa`;

interface TgUser { id: number; first_name?: string; language_code?: string }
interface TgMessage {
  chat: { id: number; type: string };
  from?: TgUser;
  text?: string;
  contact?: { phone_number: string; user_id?: number; first_name?: string };
}
interface TgUpdate {
  message?: TgMessage;
  callback_query?: { id: string; from: TgUser; data?: string; message?: { chat: { id: number }; message_id: number } };
}

export async function handleUpdate(env: Env, sql: Sql, u: TgUpdate) {
  if (u.callback_query) return handleCallback(env, sql, u.callback_query);
  const m = u.message;
  if (!m || m.chat.type !== "private" || !m.from) return;
  if (m.contact) return handleContact(env, sql, m);
  const text = m.text?.trim() ?? "";
  if (text.startsWith("/start")) return handleStart(env, sql, m, text.slice(6).trim());
  if (text === "/my") return handleMy(env, sql, m);
  // Любое другое сообщение: подсказка
  const lang = await chatLang(sql, m.from.id);
  return send(env, m.chat.id, t(lang, "welcome", { salon: env.SALON_NAME ?? "", url: env.PUBLIC_SITE_URL }),
    { reply_markup: contactKeyboard(lang) });
}

async function chatLang(sql: Sql, tgUserId: number): Promise<Lang> {
  const [c] = await sql`select lang from clients where tg_user_id = ${tgUserId}`;
  return asLang(c?.lang);
}

async function handleStart(env: Env, sql: Sql, m: TgMessage, token: string) {
  const from = m.from!;
  if (token) {
    const [a] = await sql`select id, status, lang, pending_expires_at from appointments where token = ${token}`;
    const lang = asLang(a?.lang);
    if (!a || a.status === "expired" || a.status === "cancelled" ||
        (a.status === "pending" && (a.pending_expires_at as Date) < new Date())) {
      return send(env, m.chat.id, t(lang, "expired", { url: env.PUBLIC_SITE_URL }));
    }
    if (a.status === "confirmed") return send(env, m.chat.id, t(lang, "alreadyConfirmed"));

    await sql`update appointments set tg_chat_id = ${m.chat.id} where id = ${a.id}`;
    // Клиент уже подтверждал номер раньше: подтверждаем сразу, без повторной отправки контакта
    const [client] = await sql`select id from clients where tg_user_id = ${from.id}`;
    if (client) return confirmAppointment(env, sql, a.id, client.id, m.chat.id, false);
    return send(env, m.chat.id, t(lang, "askContact"), { reply_markup: contactKeyboard(lang) });
  }

  const [staff] = await sql`select name from staff where tg_user_id = ${from.id}`;
  if (staff) return send(env, m.chat.id, t("ru", "staffLinked", { name: staff.name }));
  const lang = await chatLang(sql, from.id);
  return send(env, m.chat.id, t(lang, "welcome", { salon: env.SALON_NAME ?? "", url: env.PUBLIC_SITE_URL }),
    { reply_markup: contactKeyboard(lang) });
}

async function handleContact(env: Env, sql: Sql, m: TgMessage) {
  const from = m.from!;
  const c = m.contact!;
  // Номер должен принадлежать самому отправителю, а не быть пересланным чужим контактом
  if (c.user_id !== from.id) {
    const lang = await chatLang(sql, from.id);
    return send(env, m.chat.id, t(lang, "notOwnContact"), { reply_markup: contactKeyboard(lang) });
  }
  const phone = normalizePhone(c.phone_number);
  if (!phone) return;

  // 1) Есть неподтверждённая запись из этого чата: это клиент
  const [a] = await sql`
    select id, client_name, lang from appointments
    where tg_chat_id = ${m.chat.id} and status = 'pending' and pending_expires_at > now()
    order by created_at desc limit 1`;
  if (a) {
    const lang = asLang(a.lang);
    const client = await sql.begin(async (tx) => {
      await tx`update clients set tg_user_id = null, tg_chat_id = null
               where tg_user_id = ${from.id} and phone <> ${phone}`;
      const [row] = await tx`
        insert into clients (phone, name, tg_user_id, tg_chat_id, lang, consent_at)
        values (${phone}, ${a.client_name}, ${from.id}, ${m.chat.id}, ${lang}, now())
        on conflict (phone) do update set
          name = excluded.name, tg_user_id = excluded.tg_user_id, tg_chat_id = excluded.tg_chat_id,
          lang = excluded.lang, consent_at = now()
        returning id`;
      return row;
    });
    return confirmAppointment(env, sql, a.id, client.id, m.chat.id, true);
  }

  // 2) Номер мастера: привязываем Telegram для входа в панель
  const [staff] = await sql`
    update staff set tg_user_id = ${from.id}, tg_chat_id = ${m.chat.id}
    where phone = ${phone} and is_active returning name`;
  if (staff) {
    return send(env, m.chat.id, t("ru", "staffLinked", { name: staff.name }), { reply_markup: { remove_keyboard: true } });
  }

  // 3) Просто номер, без записи
  const lang = await chatLang(sql, from.id);
  return send(env, m.chat.id, t(lang, "unknownContact", { url: env.PUBLIC_SITE_URL }), { reply_markup: { remove_keyboard: true } });
}

async function confirmAppointment(env: Env, sql: Sql, apptId: number, clientId: number, chatId: number, phoneJustShared: boolean) {
  const [a] = await sql`
    update appointments a set status = 'confirmed', client_id = ${clientId}, confirmed_at = now(),
      pending_expires_at = null, tg_chat_id = ${chatId}
    from staff st, services s
    where a.id = ${apptId} and a.status = 'pending' and a.pending_expires_at > now()
      and st.id = a.staff_id and s.id = a.service_id
    returning ${APPT_VIEW(sql)}`;
  if (!a) {
    const [x] = await sql`select lang from appointments where id = ${apptId}`;
    return send(env, chatId, t(asLang(x?.lang), "expired", { url: env.PUBLIC_SITE_URL }));
  }
  const lang = asLang(a.lang);
  if (phoneJustShared) await send(env, chatId, t(lang, "phoneOk"), { reply_markup: { remove_keyboard: true } });
  return send(env, chatId, t(lang, "confirmed", { details: details(a as any, lang) }),
    { reply_markup: apptButtons(lang, a.id) });
}

async function handleMy(env: Env, sql: Sql, m: TgMessage) {
  const rows = await sql`
    select ${APPT_VIEW(sql)} from appointments a
    join clients c on c.id = a.client_id
    join staff st on st.id = a.staff_id join services s on s.id = a.service_id
    where c.tg_user_id = ${m.from!.id} and a.status = 'confirmed' and a.starts_at > now()
    order by a.starts_at limit 5`;
  const lang = await chatLang(sql, m.from!.id);
  if (!rows.length) return send(env, m.chat.id, t(lang, "myNone") + "\n" + env.PUBLIC_SITE_URL);
  await send(env, m.chat.id, t(lang, "myList"));
  for (const a of rows) await send(env, m.chat.id, details(a as any, lang), { reply_markup: apptButtons(lang, a.id) });
}

async function handleCallback(env: Env, sql: Sql, q: NonNullable<TgUpdate["callback_query"]>) {
  const [kind, idStr] = (q.data ?? "").split(":");
  const id = Number(idStr);
  const lang = await chatLang(sql, q.from.id);
  const answer = (text: string) => tg(env, "answerCallbackQuery", { callback_query_id: q.id, text });
  if (!Number.isInteger(id)) return answer("");

  if (kind === "c") {
    const [a] = await sql`
      update appointments a set status = 'cancelled', cancelled_at = now(), cancelled_by = 'client'
      from clients c
      where a.id = ${id} and c.id = a.client_id and c.tg_user_id = ${q.from.id}
        and a.status = 'confirmed' and a.starts_at > now()
      returning a.id`;
    if (!a) return answer(t(lang, "cannotCancel"));
    await answer("✓");
    if (q.message) await tg(env, "editMessageReplyMarkup", { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: [] } });
    return send(env, q.from.id, t(lang, "cancelled", { url: env.PUBLIC_SITE_URL }));
  }
  if (kind === "a") {
    await sql`
      update appointments a set attendance_confirmed = true from clients c
      where a.id = ${id} and c.id = a.client_id and c.tg_user_id = ${q.from.id} and a.status = 'confirmed'`;
    return answer(t(lang, "attendOk"));
  }
  return answer("");
}

/** Напоминания: за сутки и за 2 часа. Вызывается по расписанию раз в 15 минут. */
export async function sendReminders(env: Env, sql: Sql) {
  await sql`update appointments set status = 'expired' where status = 'pending' and pending_expires_at < now()`;

  const day = await sql`
    update appointments a set reminded_24 = true
    from clients c, staff st, services s
    where c.id = a.client_id and st.id = a.staff_id and s.id = a.service_id
      and a.status = 'confirmed' and not a.reminded_24
      and a.starts_at > now() + interval '3 hours' and a.starts_at <= now() + interval '24 hours'
    returning ${APPT_VIEW(sql)}, c.tg_chat_id`;
  const soon = await sql`
    update appointments a set reminded_2 = true, reminded_24 = true
    from clients c, staff st, services s
    where c.id = a.client_id and st.id = a.staff_id and s.id = a.service_id
      and a.status = 'confirmed' and not a.reminded_2
      and a.starts_at > now() and a.starts_at <= now() + interval '2 hours'
    returning ${APPT_VIEW(sql)}, c.tg_chat_id`;

  for (const a of day) {
    const lang = asLang(a.lang);
    if (a.tg_chat_id) await send(env, a.tg_chat_id, t(lang, "remind24", { details: details(a as any, lang) }), { reply_markup: apptButtons(lang, a.id, true) });
  }
  for (const a of soon) {
    const lang = asLang(a.lang);
    if (a.tg_chat_id) await send(env, a.tg_chat_id, t(lang, "remind2", { details: details(a as any, lang) }), { reply_markup: apptButtons(lang, a.id, true) });
  }
  return { day: day.length, soon: soon.length };
}

export async function notifyStaffCancelled(env: Env, sql: Sql, apptId: number) {
  const [a] = await sql`
    select ${APPT_VIEW(sql)}, c.tg_chat_id from appointments a
    join clients c on c.id = a.client_id join staff st on st.id = a.staff_id join services s on s.id = a.service_id
    where a.id = ${apptId}`;
  if (!a?.tg_chat_id) return;
  const lang = asLang(a.lang);
  await send(env, a.tg_chat_id, t(lang, "staffCancelled", { details: details(a as any, lang), url: env.PUBLIC_SITE_URL }));
}

export async function sendLoginCode(env: Env, chatId: number, code: string) {
  return send(env, chatId, t("ru", "loginCode", { code }) + "\n\n" + t("kaa", "loginCode", { code }));
}
