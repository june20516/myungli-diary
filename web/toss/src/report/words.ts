// 리포트의 날짜와 간지를 읽는 말로.
import { t } from "../copy/ko.ts";
import type { Branch, Daeun, Period, Pillar, RenderedText, Stem } from "./types.ts";

type Element = "wood" | "fire" | "earth" | "metal" | "water";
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

export function weekdayText(date: string): string {
  return `${dayText(date)} ${"일월화수목금토".charAt(weekdayOf(date))}요일`;
}

/** 2025년 ~ 2034년 정미 대운 */
export function decadeText({ startYear, endYear, pillar }: NonNullable<Daeun["period"]>): string {
  return t("toss-report.decade.range.note", { range: `${String(startYear)}년 ~ ${String(endYear)}년`, pillar: pillarText(pillar) });
}

export function periodText({ start, end }: Period): string {
  // 해가 같으면 뒤에는 되풀이하지 않습니다.
  const last = yearOf(start) === yearOf(end) ? `${String(monthOf(end))}월 ${String(at(end).getUTCDate())}일` : dayText(end);
  return `${dayText(start)} ~ ${last}`;
}
