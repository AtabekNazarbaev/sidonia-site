// Каталог услуг, свободные окошки и создание записи.
import type { Env, Sql, Lang } from "./env";
import { freeSlots, type DayHours, type Interval } from "./slots";
import { addDays, hhmmToMin, isoWeekday, localDate, localMinutes, minToHhmm, toInstant } from "./time";
import { randomToken, sha256 } from "./crypto";

export const BOOKING_HORIZON_DAYS = 30;  // на сколько дней вперёд можно записаться
export const LEAD_MIN = 30;              // минимум минут до начала записи
export const PENDING_MIN = 10;           // сколько держим время, пока клиент подтверждает в Telegram
export const SLOT_STEP_MIN = 30;         // шаг сетки окошек: 10:00, 10:30, 11:00 …

export async function catalog(sql: Sql) {
  // Запросы по очереди: пул Supabase (Transaction pooler) может зависнуть на параллельных запросах в одном соединении
  const categories = await sql`select id, name_ru, name_kaa from categories order by sort`;
  const services = await sql`select s.id, s.category_id, s.name_ru, s.name_kaa, s.desc_ru, s.desc_kaa, s.duration_min,
               min(ss.price)::int as price_from
        from services s join staff_services ss on ss.service_id = s.id
        join staff st on st.id = ss.staff_id and st.is_active
        where s.is_active group by s.id order by s.category_id, s.sort`;
  const staff = await sql`select st.id, st.name, st.category_id, st.level, st.title_ru, st.title_kaa, st.photo_url
        from staff st join categories c on c.id = st.category_id
        where st.is_active and not st.is_owner order by c.sort, st.sort`;
  const offers = await sql`select ss.staff_id, ss.service_id, ss.price, coalesce(ss.duration_min, s.duration_min) as duration_min
        from staff_services ss join services s on s.id = ss.service_id`;
  return { categories, services, staff, offers };
}

interface Offer { price: number; duration_min: number; staff_name: string }

export async function getOffer(sql: Sql, staffId: number, serviceId: number): Promise<Offer | null> {
  const [row] = await sql<Offer[]>`
    select ss.price, coalesce(ss.duration_min, s.duration_min) as duration_min, st.name as staff_name
    from staff_services ss
    join services s on s.id = ss.service_id and s.is_active
    join staff st on st.id = ss.staff_id and st.is_active
    where ss.staff_id = ${staffId} and ss.service_id = ${serviceId}`;
  return row ?? null;
}

export interface DayAvailability { date: string; slots: string[] }

/** Свободные окошки мастера под конкретную услугу на несколько дней */
export async function availability(
  sql: Sql, staffId: number, durationMin: number, fromDate: string, days: number, now = new Date(),
): Promise<DayAvailability[]> {
  const today = localDate(now);
  const lastDay = addDays(today, BOOKING_HORIZON_DAYS);
  const start = fromDate < today ? today : fromDate;
  const dates: string[] = [];
  for (let d = start; d <= lastDay && dates.length < days; d = addDays(d, 1)) dates.push(d);
  if (!dates.length) return [];

  const rangeFrom = toInstant(dates[0], 0);
  const rangeTo = toInstant(addDays(dates.at(-1)!, 1), 0);

  const hours = await sql`select weekday, start_time::text, end_time::text, break_start::text, break_end::text
        from work_hours where staff_id = ${staffId}`;
  const overrides = await sql`select day::text, is_off, start_time::text, end_time::text
        from day_overrides where staff_id = ${staffId} and day between ${dates[0]} and ${dates.at(-1)!}`;
  const appts = await sql`select starts_at, ends_at from appointments
        where staff_id = ${staffId} and starts_at < ${rangeTo} and ends_at > ${rangeFrom}
          and (status = 'confirmed' or (status = 'pending' and pending_expires_at > now()))`;

  const byWeekday = new Map(hours.map((h) => [h.weekday as number, h]));
  const byDay = new Map(overrides.map((o) => [o.day as string, o]));

  return dates.map((date) => {
    let dh: DayHours | null = null;
    const o = byDay.get(date);
    if (o) {
      dh = o.is_off ? null : { start: o.start_time, end: o.end_time };
    } else {
      const h = byWeekday.get(isoWeekday(date));
      if (h) dh = { start: h.start_time, end: h.end_time, breakStart: h.break_start, breakEnd: h.break_end };
    }
    const dayStart = toInstant(date, 0).getTime();
    const busy: Interval[] = appts
      .map((a) => [((a.starts_at as Date).getTime() - dayStart) / 60_000, ((a.ends_at as Date).getTime() - dayStart) / 60_000] as Interval)
      .filter(([s, e]) => e > 0 && s < 24 * 60);
    const notBefore = date === today ? localMinutes(now) + LEAD_MIN : 0;
    const slots = freeSlots({ hours: dh, busy, durationMin, stepMin: SLOT_STEP_MIN, notBeforeMin: notBefore }).map(minToHhmm);
    return { date, slots };
  });
}

export class BookingError extends Error {
  constructor(public code: string, public status = 400) { super(code); }
}

export interface BookingInput {
  staff_id: number; service_id: number; date: string; time: string;
  name: string; lang: Lang; consent: boolean; ip: string;
}

export async function createBooking(env: Env, sql: Sql, inp: BookingInput) {
  const offer = await getOffer(sql, inp.staff_id, inp.service_id);
  if (!offer) throw new BookingError("not_offered");

  const ipHash = (await sha256(inp.ip + "|" + env.SESSION_SECRET)).slice(0, 32);
  const [{ n }] = await sql`select count(*)::int as n from appointments
                            where ip_hash = ${ipHash} and created_at > now() - interval '1 hour'`;
  if (n >= 6) throw new BookingError("rate_limited", 429);

  // Время должно быть среди свободных окошек (заодно проверяет график, перерыв и «не в прошлом»)
  const [day] = await availability(sql, inp.staff_id, offer.duration_min, inp.date, 1);
  if (!day || day.date !== inp.date || !day.slots.includes(inp.time)) throw new BookingError("slot_unavailable", 409);

  const startsAt = toInstant(inp.date, hhmmToMin(inp.time));
  const endsAt = new Date(startsAt.getTime() + offer.duration_min * 60_000);
  const token = randomToken();

  try {
    const [row] = await sql.begin(async (tx) => {
      // освобождаем брони, которые так и не подтвердили
      await tx`update appointments set status = 'expired'
               where status = 'pending' and pending_expires_at < now()`;
      return tx`insert into appointments
          (staff_id, service_id, client_name, starts_at, ends_at, price, status, token,
           pending_expires_at, lang, ip_hash, consent_at)
        values (${inp.staff_id}, ${inp.service_id}, ${inp.name}, ${startsAt}, ${endsAt}, ${offer.price},
                'pending', ${token}, now() + make_interval(mins => ${PENDING_MIN}), ${inp.lang}, ${ipHash}, now())
        returning id, pending_expires_at`;
    });
    return {
      token,
      expires_at: row.pending_expires_at as Date,
      telegram_url: `https://t.me/${env.TELEGRAM_BOT_USERNAME}?start=${token}`,
    };
  } catch (e: any) {
    if (e?.code === "23P01") throw new BookingError("slot_taken", 409);  // сработала защита от двойной записи
    throw e;
  }
}

export async function bookingStatus(sql: Sql, token: string) {
  const [row] = await sql`
    select a.status, a.pending_expires_at, a.starts_at, a.price, st.name as master,
           s.name_ru, s.name_kaa
    from appointments a join staff st on st.id = a.staff_id join services s on s.id = a.service_id
    where a.token = ${token}`;
  if (!row) return null;
  const status = row.status === "pending" && (row.pending_expires_at as Date) < new Date() ? "expired" : row.status;
  return {
    status, master: row.master, service_ru: row.name_ru, service_kaa: row.name_kaa, price: row.price,
    date: localDate(row.starts_at), time: minToHhmm(localMinutes(row.starts_at)),
  };
}

export async function verifyTurnstile(env: Env, token: unknown, ip: string): Promise<boolean> {
  if (!env.TURNSTILE_SECRET) return true;
  if (typeof token !== "string" || !token) return false;
  const body = new FormData();
  body.append("secret", env.TURNSTILE_SECRET);
  body.append("response", token);
  if (ip) body.append("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
  const j = (await r.json()) as { success?: boolean };
  return !!j.success;
}
