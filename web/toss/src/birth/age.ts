import type { CalendarDate } from "./types.ts";

/** 리포트 주인의 최소 나이(AQ8-R2). */
export const MIN_AGE = 14;

/** 한국 시각의 오늘. */
export function koreanToday(now: Date): CalendarDate {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now);
  const value = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  return { year: value("year"), month: value("month"), day: value("day") };
}

const order = ({ year, month, day }: CalendarDate) => year * 10_000 + month * 100 + day;

/** 양력 생년월일이 오늘 만 14세가 되지 않았는지. */
export function isTooYoung(solar: CalendarDate, today: CalendarDate): boolean {
  return order({ ...solar, year: solar.year + MIN_AGE }) > order(today);
}
