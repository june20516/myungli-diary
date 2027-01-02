// "어떤 날이 언제부터 언제까지"를 하나의 모양으로. 가장 좋은 날, 여행, 이름표, 약속의 날이 모두 이 모양입니다. 그리는 법은 모릅니다.
import { t } from "../copy/ko.ts";
import { periodsOf } from "./tags.ts";
import type { Month, NewYearReport, Period, ReportTag } from "./types.ts";
import { isNextYear, lengthOf, nextDate, plain, weekdayName } from "./words.ts";

/** 이어지는 날 한 덩이. 하루뿐이면 start와 end가 같습니다. */
export interface Stretch extends Period {
  /** 양 끝을 모두 센 날 수 */
  readonly length: number;
  readonly weekdays: { readonly start: string; readonly end: string };
  readonly isPast: boolean;
  /** 흐름이 조심인 달에 드는 정도. server가 한마디(note)를 붙이는 기준과 같습니다. */
  readonly inCaution: "none" | "some" | "all";
}

export interface When {
  readonly key: string;
  readonly kind: "best" | "trip" | "promise" | "tag";
  readonly title: string;
  /** days: 드문 날들, periods: 이어지는 때, year: 한 해 내내 */
  readonly span: "days" | "periods" | "year";
  /** 날짜 순서. 잇따르는 날은 한 덩이이고, 한 해 내내이면 비어 있습니다. */
  readonly stretches: readonly Stretch[];
  /** 앞서 만든 이름표는 고른 날만 압니다. 그러면 false입니다. */
  readonly isComplete: boolean;
}

export const tagKey = ({ kind }: Pick<ReportTag, "kind">) => `tag-${kind}`;

/** 잇따르는 날을 한 덩이로 묶습니다. dates는 날짜 순서입니다. */
function joined(dates: readonly string[]): readonly Period[] {
  const periods: Period[] = [];
  for (const date of dates) {
    const last = periods.at(-1);
    if (last !== undefined && nextDate(last.end) === date) periods[periods.length - 1] = { start: last.start, end: date };
    else periods.push({ start: date, end: date });
  }
  return periods;
}

function cautionOf(period: Period, months: readonly Month[]): Stretch["inCaution"] {
  const overlaps = months.filter(({ flow, start, end }) => flow === "caution" && start <= period.end && period.start <= end);
  const cautious = overlaps.reduce((sum, { start, end }) => sum + lengthOf({ start: start > period.start ? start : period.start, end: end < period.end ? end : period.end }), 0);
  if (cautious === 0) return "none";
  return cautious === lengthOf(period) ? "all" : "some";
}

/** 해가 바뀐 뒤의 날이거나(AQ10-R1) 늦게 만들어 남은 날에서만 고른 날이면(AQ11-WB3) 제목에서 2027년을 말하지 않습니다. */
export function bestTitle({ date }: { readonly date: string }, { countsFrom = "", days }: NewYearReport["calendar"]): string {
  const madeLate = days[0] !== undefined && days[0].date < countsFrom;
  return t(madeLate || isNextYear(date) ? "toss-report.special.best.next.title" : "toss-report.special.best.title");
}

/** 특별한 날 모두, 본문의 차례대로. today보다 먼저 끝난 덩이는 지난 것입니다. */
export function whensOf({ calendar, months, specialDays: { best, trip, promise } }: NewYearReport, tags: readonly ReportTag[], today: string): readonly When[] {
  const stretchesOf = (periods: readonly Period[]) => periods.map(({ start, end }): Stretch => ({
    start, end,
    length: lengthOf({ start, end }),
    weekdays: { start: weekdayName(start), end: weekdayName(end) },
    isPast: end < today,
    inCaution: cautionOf({ start, end }, months),
  }));
  const ofTag = (tag: ReportTag): When => {
    const base = { key: tagKey(tag), kind: "tag", title: plain(tag.title) } as const;
    const periods = periodsOf(tag);
    if (periods.length > 0) return { ...base, span: "periods", stretches: stretchesOf(periods), isComplete: true };
    const { dates, allDates = [] } = tag;
    if (allDates.length > 0) return { ...base, span: "days", stretches: stretchesOf(joined(allDates)), isComplete: true };
    if (dates.length > 0) return { ...base, span: "days", stretches: stretchesOf(joined(dates)), isComplete: false };
    return { ...base, span: "year", stretches: [], isComplete: true };
  };
  return [
    best && { key: "best", kind: "best" as const, title: bestTitle(best, calendar), span: "days" as const, stretches: stretchesOf([{ start: best.date, end: best.date }]), isComplete: true },
    trip && { key: "trip", kind: "trip" as const, title: t("toss-report.special.travel.title"), span: "periods" as const, stretches: stretchesOf([trip]), isComplete: true },
    ...tags.map(ofTag),
    promise && { key: "promise", kind: "promise" as const, title: t("toss-report.special.promise.title"), span: "days" as const, stretches: stretchesOf(joined(promise.dates)), isComplete: true },
  ].filter((when) => when !== undefined);
}
