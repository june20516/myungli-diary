// 특별한 날이 언제인지 글로. 달마다의 날짜는 판(board.tsx)이 적습니다.
import { touches } from "@design/web/toss/board/board.js";
import { t } from "../copy/ko.ts";
import type { Period } from "./types.ts";
import type { Stretch, When } from "./when.ts";
import { datesIn, dayAfter, dayNumber, dayText, daysUntil, endText, lengthOf, monthTitle, periodText, shortPeriodText, weekdayName, weekdayText, weekdaysNote } from "./words.ts";

/** 이보다 길면 요일을 적지 않습니다. */
const WEEKDAYS_UP_TO = 7;
/** 첫머리의 장면이 적는 수 */
const NEAREST = 3;

/** 글로 적는 데 필요한 것만 */
export type Dates = Pick<Stretch, "start" | "end" | "length">;

/** 10월 24일(일), 6월 10~11일(목, 금), 5월 21~24일(금~월), 3월 3일~4월 5일. 화면의 요일은 어디서나 이 꼴입니다(V173). */
export const stretchText = (stretch: Dates) => stretchDays(stretch) + stretchWeekdays(stretch);

export const stretchDays = ({ start, end }: Period) => (start === end ? dayText(start) : daysText(start, end));

export function stretchWeekdays({ start, end, length }: Dates): string {
  const weekdays = [...new Set([start, end])].map((date) => weekdayName(date).charAt(0));
  return length > WEEKDAYS_UP_TO ? "" : weekdaysNote(weekdays, length);
}

/** 달과 해가 같으면 뒤에는 되풀이하지 않습니다. */
function daysText(start: string, end: string): string {
  const month = monthTitle(start.slice(0, 7));
  const isSameMonth = month === monthTitle(end.slice(0, 7));
  return isSameMonth ? `${dayText(start).replace(/일$/, "")}~${dayText(end).replace(`${month} `, "")}` : periodText({ start, end }).replace(" ~ ", "~");
}

/** 모두 22번, 2일씩 6번, 4일, 5달, 한 해 내내. "22일"은 날짜로 읽혀 번으로 셉니다(V173). 다 모르면 말하지 않습니다. */
export function countText({ span, stretches, months, isComplete }: When): string | null {
  if (span === "year") return t("toss-report.special.tag.count.label.year");
  const [first] = stretches;
  if (stretches.length === 1 && first !== undefined) {
    return months === undefined ? t("toss-report.special.tag.count.label.days", { n: first.length }) : t("toss-report.special.tag.count.label.months", { n: months });
  }
  if (!isComplete) return null;
  const isSameLength = first !== undefined && first.length > 1 && stretches.every(({ length }) => length === first.length);
  return isSameLength
    ? t("toss-report.special.tag.count.label.runs", { n: first.length, k: stretches.length })
    : t("toss-report.special.tag.count.label.times", { n: stretches.length });
}

/** 하루씩만 이 수까지 끊긴 긴 기간은 한 기간으로 적습니다. */
const GAPS_UP_TO = 3;

export interface Joined {
  readonly period: Dates;
  /** 기간 안에서 빠진 날 */
  readonly except: readonly string[];
}

/** 하루씩만 몇 번 끊긴 긴 기간이면 한 기간과 빠진 날로. 아니면 null입니다. 적는 법일 뿐 드는 날은 그대로입니다. */
export function joinedOf(stretches: readonly Dates[]): Joined | null {
  const [first] = stretches;
  const last = stretches.at(-1);
  const gaps = stretches.slice(1).map(({ start }, index) => ({ after: stretches[index]?.end ?? start, start }));
  const isJoined = gaps.length > 0 && gaps.length <= GAPS_UP_TO
    && gaps.every(({ after, start }) => daysUntil(after, start) === 2)
    && stretches.some(({ length }) => length > WEEKDAYS_UP_TO);
  if (!isJoined || first === undefined || last === undefined) return null;
  const period = { start: first.start, end: last.end };
  return { period: { ...period, length: lengthOf(period) }, except: gaps.map(({ after }) => dayAfter(after, 1)) };
}

/** 5월 3일, 7월 2일은 빼고 */
export const exceptText = ({ except }: Joined) => t("toss-report.special.all.except.label", { dates: except.map(dayText).join(", ") });

/** 이름 아래의 글. 때가 하나면 그 날짜, 여럿이면 묶음말입니다. 요일을 적지 않는 긴 기간에는 길이를 붙입니다. */
export function whenText(when: When): string | null {
  const [first] = when.stretches;
  const count = countText(when);
  const joined = joinedOf(when.stretches);
  if (joined !== null) return stretchText(joined.period);
  if (first === undefined || when.stretches.length > 1) return count;
  return first.length > WEEKDAYS_UP_TO ? [stretchText(first), count].join(", ") : stretchText(first);
}

/** 가장 가까운 날과 남은 날. 모두 지났거나 이미 시작한 기간이면 없습니다. */
export function nextText({ stretches }: When, today: string): string | null {
  const next = stretches.find(({ isPast }) => !isPast);
  if (next === undefined) return null;
  const left = daysUntil(today, next.start);
  if (left < 0) return null;
  if (left === 0) return t("toss-report.special.when.next.label.today");
  return stretches.length === 1
    ? t("toss-report.special.when.next.label.start", { n: left })
    : t("toss-report.special.when.next.label.next", { date: stretchText({ start: next.start, end: next.start, length: 1 }), n: left });
}

/** 아직 지나지 않은 날과 겹치는 조심할 때 */
export function cautionsMet(stretches: readonly Stretch[], cautions: readonly Period[]): readonly Period[] {
  const ahead = stretches.filter(({ isPast }) => !isPast);
  return cautions.filter((caution) => ahead.some((stretch) => touches(stretch, [caution])));
}

/** 아직 지나지 않은 때. 모두 지났으면 모두입니다. */
export function stretchesLeft({ stretches }: When): readonly Stretch[] {
  const ahead = stretches.filter(({ isPast }) => !isPast);
  return ahead.length > 0 ? ahead : stretches;
}

/** 가까운 셋과 그 뒤의 수 */
export function nearest(when: When): { readonly shown: readonly Stretch[]; readonly rest: number } {
  const left = stretchesLeft(when);
  const shown = left.slice(0, NEAREST);
  return { shown, rest: left.length - shown.length };
}

/** 달 이름 뒤에 적는 날. 14, 10~11, 달을 넘으면 30~5월 1. 마지막 "일"은 쓰는 쪽이 붙입니다. */
export function daysInMonth({ start, end }: Period): string {
  const first = String(dayNumber({ date: start }));
  if (start === end) return first;
  const isSameMonth = start.slice(0, 7) === end.slice(0, 7);
  return `${first}~${isSameMonth ? String(dayNumber({ date: end })) : endText({ start, end }).replace(/일$/, "")}`;
}

/** 자주 오는 날의 표에서는 토요일이나 일요일이 하루라도 든 때에만 요일을 붙입니다. 4~5(금, 토) */
export function weekendNote(stretch: Dates): string {
  const hasWeekend = datesIn(stretch).some((date) => "토일".includes(weekdayName(date).charAt(0)));
  return hasWeekend ? stretchWeekdays(stretch) : "";
}

/** 낭독기로는 요일을 온전히 읽습니다: 4월 11일 일요일 ~ 12일 월요일 */
export const spokenStretch = ({ start, end }: Stretch) => (start === end ? weekdayText(start) : shortPeriodText({ start, end }, weekdayText));
