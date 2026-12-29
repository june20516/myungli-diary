// 날짜와 시각을 읽는 말로 바꿉니다.
import type { Birth, CalendarDate } from "../birth/types.ts";
import { t } from "./ko.ts";

type BirthDate = Pick<Birth, "calendar" | "date" | "isLeapMonth">;

const plainDate = ({ year, month, day }: CalendarDate) => `${String(year)}년 ${String(month)}월 ${String(day)}일`;

function calendarName({ calendar, isLeapMonth }: BirthDate): "solar" | "lunar" | "leap" {
  if (calendar === "solar") return "solar";
  return isLeapMonth ? "leap" : "lunar";
}

/** 음력 윤달 1990년 5월 15일 */
export function dateText(birth: BirthDate): string {
  return t(`toss-birth.date.echo.${calendarName(birth)}`, { date: plainDate(birth.date) });
}

/** 14:30 → 오후 2시 30분 */
export function timeText(value: string): string {
  const [hour = 0, minute = 0] = value.split(":").map(Number);
  return `${hour < 12 ? "오전" : "오후"} ${String(hour % 12 === 0 ? 12 : hour % 12)}시${minute === 0 ? "" : ` ${String(minute)}분`}`;
}

/** 사주 한 줄: 날짜와 시각 */
export function birthText(birth: Birth): string {
  const date = plainDate(birth.date);
  if (birth.time.status === "known") return t(`toss-confirm.who.birth.value.${calendarName(birth)}`, { date, time: timeText(birth.time.value) });
  return t(`toss-confirm.who.birth.value.${calendarName(birth)}TimeUnknown`, { date });
}

/** 한국 날짜로 2026년 12월 29일 */
export function dayText(instant: string): string {
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" }).format(new Date(instant));
}
