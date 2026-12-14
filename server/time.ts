// Время салона: Нукус, UTC+5 круглый год (перехода на летнее время нет).
export const SALON_OFFSET_MIN = 5 * 60;
const OFFSET_MS = SALON_OFFSET_MIN * 60_000;

/** "2026-12-15" — дата в Нукусе для момента времени */
export function localDate(d: Date): string {
  return new Date(d.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

/** Минуты от полуночи по Нукусу */
export function localMinutes(d: Date): number {
  const t = new Date(d.getTime() + OFFSET_MS);
  return t.getUTCHours() * 60 + t.getUTCMinutes();
}

/** День недели по ISO: 1 = понедельник … 7 = воскресенье */
export function isoWeekday(date: string): number {
  const wd = new Date(date + "T00:00:00Z").getUTCDay();
  return wd === 0 ? 7 : wd;
}

/** Момент времени из даты и минут по Нукусу */
export function toInstant(date: string, minutes: number): Date {
  return new Date(Date.parse(date + "T00:00:00Z") + minutes * 60_000 - OFFSET_MS);
}

export function addDays(date: string, n: number): string {
  return new Date(Date.parse(date + "T00:00:00Z") + n * 86_400_000).toISOString().slice(0, 10);
}

/** "09:30" или "09:30:00" → 570 */
export function hhmmToMin(s: string): number {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
}

export function minToHhmm(n: number): string {
  return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
}

export function isValidDate(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z"));
}
