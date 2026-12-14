import { describe, expect, it } from "vitest";
import { freeSlots, workingIntervals } from "../server/slots";
import { isoWeekday, localDate, localMinutes, toInstant, minToHhmm } from "../server/time";

const day = { start: "10:00", end: "20:00", breakStart: "14:00", breakEnd: "15:00" };
const fmt = (xs: number[]) => xs.map(minToHhmm);

describe("workingIntervals", () => {
  it("делит день перерывом", () => {
    expect(workingIntervals(day)).toEqual([[600, 840], [900, 1200]]);
  });
  it("выходной — пусто", () => {
    expect(workingIntervals(null)).toEqual([]);
  });
});

describe("freeSlots", () => {
  it("услуга не переходит через перерыв и конец дня", () => {
    const s = fmt(freeSlots({ hours: day, busy: [], durationMin: 60 }));
    expect(s[0]).toBe("10:00");
    expect(s).toContain("13:00");
    expect(s).not.toContain("13:15");   // 13:15–14:15 задело бы перерыв
    expect(s).toContain("15:00");
    expect(s.at(-1)).toBe("19:00");     // 19:00–20:00 последнее окно
  });

  it("занятое время исключается, соседние окна остаются", () => {
    // запись 11:00–12:00
    const s = fmt(freeSlots({ hours: day, busy: [[660, 720]], durationMin: 60 }));
    expect(s).toContain("10:00");       // 10:00–11:00 вплотную — можно
    expect(s).not.toContain("10:15");
    expect(s).not.toContain("11:45");
    expect(s).toContain("12:00");
  });

  it("сегодня — не раньше заданного времени и по сетке", () => {
    const s = fmt(freeSlots({ hours: day, busy: [], durationMin: 30, notBeforeMin: 16 * 60 + 7 }));
    expect(s[0]).toBe("16:15");
  });

  it("длинная услуга, которая не влезает ни в один интервал", () => {
    expect(freeSlots({ hours: day, busy: [], durationMin: 320 })).toEqual([]);
  });
});

describe("время Нукуса (UTC+5)", () => {
  it("переводит местное время в момент и обратно", () => {
    const d = toInstant("2026-12-15", 10 * 60);
    expect(d.toISOString()).toBe("2026-12-15T05:00:00.000Z");
    expect(localDate(d)).toBe("2026-12-15");
    expect(localMinutes(d)).toBe(600);
  });
  it("поздний вечер UTC — уже следующий день в Нукусе", () => {
    expect(localDate(new Date("2026-12-14T20:30:00Z"))).toBe("2026-12-15");
  });
  it("день недели ISO", () => {
    expect(isoWeekday("2026-12-14")).toBe(1);  // понедельник
    expect(isoWeekday("2026-12-20")).toBe(7);  // воскресенье
  });
});
