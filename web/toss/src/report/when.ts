// "어떤 날이 언제부터 언제까지"를 하나의 모양으로. 가장 좋은 날, 여행, 이름표, 약속의 날이 모두 이 모양입니다. 그리는 법은 모릅니다.
import { runsOf, touches } from "@design/web/toss/board/board.js";
import { t } from "../copy/ko.ts";
import { periodsOf } from "./tags.ts";
import type { NewYearReport, Period, ReportTag } from "./types.ts";
import { isNextYear, lengthOf, plain } from "./words.ts";

/** 이어지는 날 한 덩이. 하루뿐이면 start와 end가 같습니다. */
export interface Stretch extends Period {
  /** 양 끝을 모두 센 날 수 */
  readonly length: number;
  readonly isPast: boolean;
  /** 흐름이 조심인 달에 하루라도 드는지 */
  readonly inCaution: boolean;
}

export interface When {
  readonly key: string;
  readonly kind: "best" | "trip" | "promise" | "tag";
  readonly title: string;
  /** days: 드문 날들, periods: 이어지는 때, year: 한 해 내내 */
  readonly span: "days" | "periods" | "year";
  /** 날짜 순서. 잇따르는 날은 한 덩이이고, 한 해 내내이면 비어 있습니다. */
  readonly stretches: readonly Stretch[];
  /** 달로 세는 기간(다섯 달 이어지는 때)의 달 수 */
  readonly months?: number | undefined;
  /** 앞서 만든 이름표는 고른 날이나 첫째 때만 압니다. 그러면 false이고, 수나 "모두"를 말할 수 없습니다. */
  readonly isComplete: boolean;
}

export const tagKey = ({ kind }: Pick<ReportTag, "kind">) => `tag-${kind}`;

/** 해가 바뀐 뒤의 날이거나(AQ10-R1) 늦게 만들어 남은 날에서만 고른 날이면(AQ11-WB3) 제목에서 2027년을 말하지 않습니다. */
export function bestTitle({ date }: { readonly date: string }, { countsFrom = "", days }: NewYearReport["calendar"]): string {
  const madeLate = days[0] !== undefined && days[0].date < countsFrom;
  return t(madeLate || isNextYear(date) ? "toss-report.special.best.next.title" : "toss-report.special.best.title");
}

/** 리포트를 만든 날. 앞 리포트는 이 해의 첫날부터 셉니다. */
export const madeOn = ({ start, calendar: { countsFrom = start } }: NewYearReport) => countsFrom;

/** 조심할 때: 흐름이 조심인 달의 기간. 잇따르는 달은 한 덩이입니다. */
export function cautionsOf({ months }: Pick<NewYearReport, "months">): readonly Period[] {
  const periods: Period[] = [];
  months.forEach(({ flow, start, end }, index) => {
    if (flow !== "caution") return;
    const before = months[index - 1]?.flow === "caution" ? periods.pop() : undefined;
    periods.push({ start: before?.start ?? start, end });
  });
  return periods;
}

/** 아직 끝나지 않은 조심할 때. 늦게 산 사람에게는 산 날 전에 끝난 것을 말하지 않습니다. */
export function cautionsLeft(report: NewYearReport, today: string): readonly Period[] {
  return cautionsOf(report).filter(({ end }) => end >= today && end >= madeOn(report));
}

/** 특별한 날 모두, 본문의 차례대로. today보다 먼저 끝난 덩이는 지난 것입니다. */
export function whensOf(report: NewYearReport, tags: readonly ReportTag[], today: string): readonly When[] {
  const { calendar, specialDays: { best, trip, promise } } = report;
  const cautions = cautionsOf(report);
  const stretchesOf = (periods: readonly Period[]) => periods.map(({ start, end }): Stretch => ({
    start, end,
    length: lengthOf({ start, end }),
    isPast: end < today,
    inCaution: touches({ start, end }, cautions),
  }));
  const ofTag = (tag: ReportTag): When => {
    const base = { key: tagKey(tag), kind: "tag", title: plain(tag.title) } as const;
    const periods = periodsOf(tag);
    if (periods.length > 0) return { ...base, span: "periods", stretches: stretchesOf(periods), months: tag.count?.unit === "month" ? tag.count.value : undefined, isComplete: tag.allPeriods !== undefined };
    const { dates, allDates = [] } = tag;
    if (allDates.length > 0) return { ...base, span: "days", stretches: stretchesOf(runsOf(allDates)), isComplete: true };
    if (dates.length > 0) return { ...base, span: "days", stretches: stretchesOf(runsOf(dates)), isComplete: false };
    return { ...base, span: "year", stretches: [], isComplete: true };
  };
  return [
    best && { key: "best", kind: "best" as const, title: bestTitle(best, calendar), span: "days" as const, stretches: stretchesOf([{ start: best.date, end: best.date }]), isComplete: true },
    trip && { key: "trip", kind: "trip" as const, title: t("toss-report.special.travel.title"), span: "periods" as const, stretches: stretchesOf([trip]), isComplete: true },
    ...tags.map(ofTag),
    promise && { key: "promise", kind: "promise" as const, title: t("toss-report.special.promise.title"), span: "days" as const, stretches: stretchesOf(runsOf(promise.dates)), isComplete: true },
  ].filter((when) => when !== undefined);
}
