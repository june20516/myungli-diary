// 날짜와 시각을 읽는 말로 바꿉니다.
import type { Birth, CalendarDate } from "../birth/types.ts";
import { t } from "./ko.ts";

export function dateText(calendar: Birth["calendar"], { year, month, day }: CalendarDate, isLeapMonth: boolean): string {
  const name = t(calendar === "lunar" ? "toss-birth.calendar.lunar.label" : "toss-birth.calendar.solar.label");
  return `${name} ${String(year)}년 ${isLeapMonth ? "윤" : ""}${String(month)}월 ${String(day)}일`;
}

/** 14:30 → 오후 2시 30분 */
export function timeText(value: string): string {
  const [hour = 0, minute = 0] = value.split(":").map(Number);
  return `${hour < 12 ? "오전" : "오후"} ${String(hour % 12 === 0 ? 12 : hour % 12)}시${minute === 0 ? "" : ` ${String(minute)}분`}`;
}

/** 한국 날짜로 12월 29일 */
export function dayText(instant: string): string {
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" }).format(new Date(instant));
}
