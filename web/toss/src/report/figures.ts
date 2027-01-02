// 그림마다 무엇을 그릴지 고릅니다. 어떻게 그릴지(자리, 크기, 색)는 그리는 부품이 정합니다. 화면과 파일이 함께 씁니다.
import type { Daeun, Day, LuckLevel, Month } from "./types.ts";
import { dayNumber, groupByMonth, weekdayOf } from "./words.ts";

/** 한 해를 길이가 같은 줄로 나눕니다. */
export function yearRows(days: readonly Day[], rows: number): readonly { readonly first: Day; readonly last: Day; readonly days: readonly Day[] }[] {
  const size = Math.ceil(days.length / rows);
  return Array.from({ length: rows }, (_, row) => days.slice(row * size, (row + 1) * size)).flatMap((line) => {
    const [first, last] = [line[0], line.at(-1)];
    return first === undefined || last === undefined ? [] : [{ first, last, days: line }];
  });
}

const THIS_YEAR = 2027;
const DECADE = 10;

export interface DecadeYear {
  readonly year: number;
  readonly place: "gone" | "now" | "ahead";
}

/** 대운 10년의 해마다, 올해보다 앞인지 뒤인지 */
export function decadeYears({ startYear }: NonNullable<Daeun["period"]>): readonly DecadeYear[] {
  return Array.from({ length: DECADE }, (_, index) => {
    const year = startYear + index;
    return { year, place: year === THIS_YEAR ? "now" : year < THIS_YEAR ? "gone" : "ahead" };
  });
}

export interface SheetDay {
  readonly date: string;
  readonly number: number;
  readonly level: LuckLevel;
  readonly isPast: boolean;
  readonly isLit: boolean;
}

/** 달마다 한 줄. key는 2027-02 모양입니다. */
export function sheetRows(days: readonly Day[], today: string, lit: ReadonlySet<string>): readonly { readonly key: string; readonly days: readonly SheetDay[] }[] {
  return groupByMonth(days).map(({ key, days: month }) => ({
    key,
    days: month.map((day) => ({ date: day.date, number: dayNumber(day), level: day.luckLevel, isPast: day.date < today, isLit: lit.has(day.date) })),
  }));
}

export interface WeekCells {
  /** 첫날 앞의 빈칸 수. 일요일부터 셉니다. */
  readonly blanks: number;
  /** from보다 앞선 날은 등급이 없습니다. */
  readonly days: readonly { readonly date: string; readonly number: number; readonly level: LuckLevel | null }[];
}

/** 요일을 맞춘 달력 한 장. 날이 없으면 null입니다. */
export function weekCells(days: readonly Day[], from: string): WeekCells | null {
  const [first] = days;
  if (first === undefined) return null;
  return { blanks: weekdayOf(first.date), days: days.map((day) => ({ date: day.date, number: dayNumber(day), level: day.date < from ? null : day.luckLevel })) };
}

export interface MonthMark<Look> {
  readonly start: string;
  /** 눈여겨볼 달이 아니면 없습니다. */
  readonly look: Look | undefined;
}

/** 열두 달마다 그 달이 드는 첫째 때의 모습 */
export function monthMarks<Look>(months: readonly Pick<Month, "start">[], lookOf: (start: string) => Look | undefined): readonly MonthMark<Look>[] {
  return months.map(({ start }) => ({ start, look: lookOf(start) }));
}
