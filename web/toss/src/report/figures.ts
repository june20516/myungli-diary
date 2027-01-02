// 그림마다 무엇을 그릴지 고릅니다. 어떻게 그릴지(자리, 크기, 색)는 그리는 부품이 정합니다. 화면과 파일이 함께 씁니다.
import type { Daeun, Day, LuckLevel } from "./types.ts";
import { dayNumber, weekdayOf } from "./words.ts";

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
