// 특별한 날을 모아 보는 곳의 묶음(design README "모아 보는 곳"). 무엇이 어디에 드는지만 정하고, 그리는 법은 모릅니다.
import { touches } from "@design/web/toss/board/board.js";
import type { SpecialItem } from "./special.tsx";
import type { Period } from "./types.ts";
import { stretchesLeft } from "./when-words.ts";
import type { Stretch, When } from "./when.ts";
import { datesIn } from "./words.ts";

/** 여기까지는 드물게 오는 날입니다. */
const RARE_UP_TO = 6;
/** 한 번이라도 이보다 길면 길게 이어지는 때입니다. */
const WEEK = 7;

export type GroupName = "rare" | "long" | "often";

export function groupOf({ span, stretches }: When): GroupName {
  if (span === "year" || stretches.some(({ length }) => length > WEEK)) return "long";
  return stretches.length > RARE_UP_TO ? "often" : "rare";
}

/** 묶음마다 본문의 차례대로. 한 해 내내는 묶음의 끝입니다. */
export function groupsOf(items: readonly SpecialItem[]): Readonly<Record<GroupName, readonly SpecialItem[]>> {
  const inGroup = (name: GroupName) => items.filter(({ when }) => groupOf(when) === name);
  const isYear = ({ when }: SpecialItem) => when.span === "year";
  const long = inGroup("long");
  return { rare: inGroup("rare"), long: [...long.filter((item) => !isYear(item)), ...long.filter(isYear)], often: inGroup("often") };
}

/** 길게 이어지는 때를 뺀 것. 달력과 겹치는 날은 이것만 봅니다. */
export const shortItems = (items: readonly SpecialItem[]) => items.filter(({ when }) => groupOf(when) !== "long");

/** 드는 날이 모두 같은지 */
const sameDays = (one: SpecialItem, other: SpecialItem) => datesKey(one) === datesKey(other);
const datesKey = ({ when }: SpecialItem) => when.stretches.map(({ start, end }) => `${start}~${end}`).join();
export const allSameDays = ([first, ...others]: readonly SpecialItem[]) => first !== undefined && others.every((item) => sameDays(first, item));

/** 표의 칸. 날이 모두 같은 이름은 한 칸에 모읍니다. */
export function ledgerColumns(often: readonly SpecialItem[]): readonly (readonly SpecialItem[])[] {
  const firsts = often.filter((item, index) => often.findIndex((other) => sameDays(item, other)) === index);
  return firsts.map((first) => often.filter((item) => sameDays(first, item)));
}

/** 자주 오는 날의 표에서 줄이 되는 달. 2027-02 모양입니다. */
export function ledgerMonths(often: readonly SpecialItem[]): readonly string[] {
  const months = often.flatMap(({ when }) => stretchesLeft(when).map(({ start }) => start.slice(0, 7)));
  return [...new Set(months)].sort();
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
