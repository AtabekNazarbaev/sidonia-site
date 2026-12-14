// Расчёт свободных окошек. Чистая функция без базы, поэтому её легко проверить тестами.
import { hhmmToMin } from "./time";

export interface DayHours {
  start: string;          // "10:00"
  end: string;            // "20:00"
  breakStart?: string | null;
  breakEnd?: string | null;
}

/** Интервал в минутах от полуночи: [from, to) */
export type Interval = [number, number];

/** Рабочие интервалы дня с учётом перерыва */
export function workingIntervals(h: DayHours | null): Interval[] {
  if (!h) return [];
  const s = hhmmToMin(h.start);
  const e = hhmmToMin(h.end);
  if (h.breakStart && h.breakEnd) {
    const bs = hhmmToMin(h.breakStart);
    const be = hhmmToMin(h.breakEnd);
    return [[s, bs], [be, e]].filter(([a, b]) => b > a) as Interval[];
  }
  return [[s, e]];
}

export interface SlotInput {
  hours: DayHours | null;   // null = выходной
  busy: Interval[];         // занятое время мастера в этот день
  durationMin: number;
  stepMin?: number;         // шаг сетки, по умолчанию 15 минут
  notBeforeMin?: number;    // для сегодняшнего дня: не раньше этого времени
}

/**
 * Возвращает минуты начала всех окошек, в которые услуга помещается целиком:
 * внутри одного рабочего интервала (не через перерыв) и без пересечения с занятым временем.
 */
export function freeSlots({ hours, busy, durationMin, stepMin = 15, notBeforeMin = 0 }: SlotInput): number[] {
  const result: number[] = [];
  for (const [from, to] of workingIntervals(hours)) {
    let t = Math.max(from, Math.ceil(notBeforeMin / stepMin) * stepMin);
    // сетка от начала рабочего интервала: 10:00, 10:15, …
    if ((t - from) % stepMin !== 0) t = from + Math.ceil((t - from) / stepMin) * stepMin;
    for (; t + durationMin <= to; t += stepMin) {
      const end = t + durationMin;
      if (!busy.some(([bs, be]) => t < be && bs < end)) result.push(t);
    }
  }
  return result;
}
