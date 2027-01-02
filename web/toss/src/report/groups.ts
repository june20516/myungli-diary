// 특별한 날을 모아 보는 곳에서 무엇을 어디에 적을지만 정하고, 그리는 법은 모릅니다(design README "모아 보는 곳").
import { touches } from "@design/web/toss/board/board.js";
import type { SpecialItem } from "./special.tsx";
import type { Period } from "./types.ts";
import { stretchesLeft } from "./when-words.ts";
import type { Stretch, When } from "./when.ts";
import { datesIn } from "./words.ts";

/** 한 번이라도 이보다 길면 길게 이어지는 때입니다. */
const WEEK = 7;

export const isLong = ({ span, stretches }: When) => span === "year" || stretches.some(({ length }) => length > WEEK);

const timesLeft = ({ when }: SpecialItem) => stretchesLeft(when).length;

export interface Kinds {
  /** 남은 날이 한 번뿐 */
  readonly once: readonly SpecialItem[];
  /** 여러 번. 적은 것부터 */
  readonly many: readonly SpecialItem[];
  /** 길게 이어지는 때. 한 해 내내가 끝입니다. */
  readonly long: readonly SpecialItem[];
}

export function kindsOf(items: readonly SpecialItem[]): Kinds {
  const short = shortItems(items);
  const isYear = ({ when }: SpecialItem) => when.span === "year";
  const long = items.filter(({ when }) => isLong(when));
  return {
    once: short.filter((item) => timesLeft(item) === 1),
    many: short.filter((item) => timesLeft(item) > 1).sort((a, b) => timesLeft(a) - timesLeft(b)),
    long: [...long.filter((item) => !isYear(item)), ...long.filter(isYear)],
  };
}

/** 길게 이어지는 때를 뺀 것. 달력과 겹치는 날은 이것만 봅니다. */
export const shortItems = (items: readonly SpecialItem[]) => items.filter(({ when }) => !isLong(when));

/** 드는 날이 모두 같은지 */
const sameDays = (one: SpecialItem, other: SpecialItem) => datesKey(one) === datesKey(other);
const datesKey = ({ when }: SpecialItem) => when.stretches.map(({ start, end }) => `${start}~${end}`).join();
export const allSameDays = ([first, ...others]: readonly SpecialItem[]) => first !== undefined && others.every((item) => sameDays(first, item));

/** 표의 칸. 날이 모두 같은 이름은 한 칸에 모읍니다. */
export function columnsOf(many: readonly SpecialItem[]): readonly (readonly SpecialItem[])[] {
  const firsts = many.filter((item, index) => many.findIndex((other) => sameDays(item, other)) === index);
  return firsts.map((first) => many.filter((item) => sameDays(first, item)));
}

export interface Overlap {
  readonly items: readonly SpecialItem[];
  readonly dates: readonly string[];
}

/** 하루에 이름이 둘 넘게 드는 남은 날. 같은 이름끼리 겹치는 날은 한데 모읍니다. */
export function overlapsOf(items: readonly SpecialItem[], today: string): readonly Overlap[] {
  const short = shortItems(items);
  const dates = new Set(short.flatMap(({ when }) => when.stretches.flatMap(datesIn)));
  const overlaps = new Map<string, { readonly items: readonly SpecialItem[]; readonly dates: string[] }>();
  for (const date of [...dates].filter((date) => date >= today).sort()) {
    const here = itemsOn(short, date);
    if (here.length < 2) continue;
    const names = here.map(({ when }) => when.key).join(" ");
    const overlap = overlaps.get(names) ?? { items: here, dates: [] };
    overlap.dates.push(date);
    overlaps.set(names, overlap);
  }
  return [...overlaps.values()];
}

/** 한 번 오는 일이 끼었거나 함께 해도 되는 짝의 안내. 글 자리 overlap.rule.note의 이름이고, 화면에 놓이는 차례입니다. */
const RULES = ["best", "trip", "single", "one", "together"] as const;
type OverlapRule = (typeof RULES)[number];

const isInside = (inner: SpecialItem, outer: SpecialItem) => inner.when.stretches.every(({ start, end }) => outer.when.stretches.some((one) => one.start <= start && end <= one.end));

/** 여러 번 오는 일끼리면 null */
export function ruleOf(items: readonly SpecialItem[]): OverlapRule | null {
  const singles = items.filter((item) => timesLeft(item) === 1);
  const [first, second] = singles;
  const isOneInOther = items.length === 2 && first !== undefined && second !== undefined && (isInside(first, second) || isInside(second, first));
  if (allSameDays(items) || isOneInOther) return "together";
  if (singles.length > 1) return "one";
  if (first === undefined) return null;
  const { kind } = first.when;
  return kind === "best" || kind === "trip" ? kind : "single";
}

/** 오늘부터 남은 날수. 나흘 이어지는 때는 나흘이고, 이미 시작했으면 남은 날만 셉니다(AQ14-R10). */
const daysLeft = ({ when }: SpecialItem, today: string) => when.stretches.flatMap(datesIn).filter((date) => date >= today).length;

/** 남은 날수가 가장 적은 이름. 둘 넘게 같으면 null */
export function fewestOf(items: readonly SpecialItem[], today: string): SpecialItem | null {
  const fewest = Math.min(...items.map((item) => daysLeft(item, today)));
  const [first, ...others] = items.filter((item) => daysLeft(item, today) === fewest);
  return first === undefined || others.length > 0 ? null : first;
}

export interface RuledOverlaps {
  readonly rule: OverlapRule;
  readonly overlaps: readonly Overlap[];
}

/** 여러 번 오는 일끼리 겹친 짝. 하나만 고른다면 first부터이고, 남은 날수가 같으면 null입니다. */
export interface ChoiceOverlaps {
  readonly first: SpecialItem | null;
  readonly overlaps: readonly Overlap[];
}

/** 같은 안내를 따르는 짝끼리 모읍니다(AQ14-R6). */
export function overlapGroups(overlaps: readonly Overlap[], today: string): { readonly ruled: readonly RuledOverlaps[]; readonly choices: readonly ChoiceOverlaps[] } {
  const ruled = RULES.map((rule) => ({ rule, overlaps: overlaps.filter(({ items }) => ruleOf(items) === rule) }));
  const often = overlaps.filter(({ items }) => ruleOf(items) === null);
  const firsts = [...new Set(often.map(({ items }) => fewestOf(items, today)))];
  return {
    ruled: ruled.filter(({ overlaps: some }) => some.length > 0),
    choices: firsts.map((first) => ({ first, overlaps: often.filter(({ items }) => fewestOf(items, today) === first) })),
  };
}

export const itemsOn = (items: readonly SpecialItem[], date: string) => items.filter(({ when }) => when.stretches.some(({ start, end }) => start <= date && date <= end));

export interface NamedStretch {
  readonly stretch: Stretch;
  readonly items: readonly SpecialItem[];
}

/** 이 기간에 드는 남은 날과 그 이름. 시작과 끝이 같은 것은 한 줄입니다. */
export function stretchesIn(items: readonly SpecialItem[], period: Period): readonly NamedStretch[] {
  const rows = new Map<string, NamedStretch>();
  for (const item of shortItems(items)) {
    for (const stretch of item.when.stretches) {
      if (stretch.isPast || !touches(stretch, [period])) continue;
      const key = `${stretch.start} ${stretch.end}`;
      rows.set(key, { stretch, items: [...(rows.get(key)?.items ?? []), item] });
    }
  }
  return [...rows.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, row]) => row);
}

/** 좁은 칸의 이름: "여럿이 모이기 좋은 날"은 "여럿이 모이기". 꼴이 다르면 그대로 둡니다. */
export const shortTitle = (title: string) => title.replace(/기 좋은 \S+$/, "기");
