// 리포트의 날짜와 간지를 읽는 말로.
import { t } from "../copy/ko.ts";
import type { Branch, Daeun, Day, Period, Pillar, RenderedText, Stem } from "./types.ts";

export const ELEMENTS = [["wood", "목"], ["fire", "화"], ["earth", "토"], ["metal", "금"], ["water", "수"]] as const;
type Element = (typeof ELEMENTS)[number][0];
export type Letter = readonly [hanja: string, reading: string, element: Element];

export const STEMS: Readonly<Record<Stem, Letter>> = {
  gap: ["甲", "갑", "wood"], eul: ["乙", "을", "wood"], byeong: ["丙", "병", "fire"], jeong: ["丁", "정", "fire"], mu: ["戊", "무", "earth"],
  gi: ["己", "기", "earth"], gyeong: ["庚", "경", "metal"], sin: ["辛", "신", "metal"], im: ["壬", "임", "water"], gye: ["癸", "계", "water"],
};
export const BRANCHES: Readonly<Record<Branch, Letter>> = {
  ja: ["子", "자", "water"], chuk: ["丑", "축", "earth"], in: ["寅", "인", "wood"], myo: ["卯", "묘", "wood"], jin: ["辰", "진", "earth"], sa: ["巳", "사", "fire"],
  o: ["午", "오", "fire"], mi: ["未", "미", "earth"], shin: ["申", "신", "metal"], yu: ["酉", "유", "metal"], sul: ["戌", "술", "earth"], hae: ["亥", "해", "water"],
};

export function plain({ segments }: RenderedText): string {
  return segments.map(({ text }) => text).join("");
}

/** 굵게 보일 첫 문장과 나머지 풀이. 한 문장뿐이면 rest가 비고, leadCount가 없으면 나누지 않아 null입니다. */
export function leadAndRest({ segments, leadCount }: RenderedText): { readonly lead: string; readonly rest: string } | null {
  if (leadCount === undefined) return null;
  return { lead: plain({ segments: segments.slice(0, leadCount) }), rest: plain({ segments: segments.slice(leadCount) }).trimStart() };
}

export const firstSentence = (text: RenderedText) => leadAndRest(text)?.lead ?? plain(text);

export function pillarText({ stem, branch }: Pillar): string {
  return STEMS[stem][1] + BRANCHES[branch][1];
}

const FIRST_YEAR = 2027;
const at = (date: string) => new Date(`${date}T00:00:00Z`);
export const yearOf = (date: string) => at(date).getUTCFullYear();
export const monthOf = (date: string) => at(date).getUTCMonth() + 1;
/** 일요일이 0 */
export const weekdayOf = (date: string) => at(date).getUTCDay();

/** 2028년의 날에는 해를 붙입니다. */
export function dayText(date: string): string {
  const day = `${String(monthOf(date))}월 ${String(at(date).getUTCDate())}일`;
  return yearOf(date) === FIRST_YEAR ? day : `${String(yearOf(date))}년 ${day}`;
}

export const weekdayName = (date: string) => `${"일월화수목금토".charAt(weekdayOf(date))}요일`;

/** (일), (수, 목), (금~월). 셋부터는 양 끝만 적습니다. */
export const weekdaysNote = (names: readonly string[], length: number) => `(${names.join(length > 2 ? "~" : ", ")})`;

export function weekdayText(date: string): string {
  return `${dayText(date)} ${weekdayName(date)}`;
}

export const dayNumber = ({ date }: Pick<Day, "date">) => Number(date.slice(8));

const DAY_MS = 86_400_000;
/** from에서 to까지 남은 날 수 */
export const daysUntil = (from: string, to: string) => (at(to).getTime() - at(from).getTime()) / DAY_MS;
/** date에서 days일 뒤 */
export const dayAfter = (date: string, days: number) => new Date(at(date).getTime() + days * DAY_MS).toISOString().slice(0, 10);
/** 기간의 하루하루 */
export const datesIn = (period: Period) => Array.from({ length: lengthOf(period) }, (_, index) => dayAfter(period.start, index));
/** 양 끝을 모두 센 날 수 */
export const lengthOf = ({ start, end }: Period) => daysUntil(start, end) + 1;

export const isNextYear = (date: string) => yearOf(date) !== FIRST_YEAR;

/** 달력의 달마다. key는 2027-02 모양입니다. */
export function groupByMonth<T extends Pick<Day, "date">>(days: readonly T[]): readonly { readonly key: string; readonly days: readonly T[] }[] {
  const months = new Map<string, T[]>();
  for (const day of days) {
    const key = day.date.slice(0, 7);
    const month = months.get(key);
    if (month === undefined) months.set(key, [day]);
    else month.push(day);
  }
  return [...months].map(([key, month]) => ({ key, days: month }));
}

/** 2월, 2028년 1월. key는 2027-02 모양입니다. */
export function monthTitle(key: string): string {
  const first = `${key}-01`;
  const month = `${String(monthOf(first))}월`;
  return yearOf(first) === FIRST_YEAR ? month : `${String(yearOf(first))}년 ${month}`;
}

/** 2025년 ~ 2034년 정미 대운 */
export function decadeText({ startYear, endYear, pillar }: NonNullable<Daeun["period"]>): string {
  return t("toss-report.decade.range.note", { range: `${String(startYear)}년 ~ ${String(endYear)}년`, pillar: pillarText(pillar) });
}

/** 기간의 끝 날. 해가 같으면 되풀이하지 않습니다. */
export const endText = ({ start, end }: Period) => (yearOf(start) === yearOf(end) ? `${String(monthOf(end))}월 ${String(at(end).getUTCDate())}일` : dayText(end));

export const periodText = (period: Period) => `${dayText(period.start)} ~ ${endText(period)}`;

/** 9월 16일 목요일 ~ 19일 일요일. 달이 같으면 뒤에는 되풀이하지 않습니다. */
export function shortPeriodText({ start, end }: Period, textOf: (date: string) => string): string {
  const month = monthTitle(end.slice(0, 7));
  const last = monthTitle(start.slice(0, 7)) === month ? textOf(end).replace(`${month} `, "") : textOf(end);
  return `${textOf(start)} ~ ${last}`;
}
