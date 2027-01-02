// 한 해를 한눈에: 가장 힘낼 때, 조심할 때, 하나만 기억할 것. 늘 석 줄입니다(AQ10-S1).
import { Fragment, type ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { ChapterSheep } from "./band.tsx";
import { MonthCells, Sign, isOver } from "./cells.tsx";
import { PeriodTitle, SpokenPause } from "./text.tsx";
import type { Glance, GlanceCaution, GlanceMonth, Month, NewYearReport, Period } from "./types.ts";
import { dayText, monthTitle, periodText, plain, weekdayName } from "./words.ts";

/** 10월, 이어지면 8월 ~ 10월. 해가 바뀐 뒤의 달이면 2028년 1월 */
export function monthNames({ start, end }: Period, months: readonly Month[]): string {
  const last = months.find((month) => month.end === end)?.start ?? start;
  return [...new Set([start, last])].map((date) => monthTitle(date.slice(0, 7))).join(" ~ ");
}

const ownPeriod = ({ start, end }: GlanceMonth): readonly Period[] => (start === undefined || end === undefined ? [] : [{ start, end }]);

export interface GlanceTime {
  readonly label: string;
  readonly periods: readonly Period[];
}

const within = ({ start, end }: Period, periods: readonly Period[]) => periods.some((period) => period.start <= start && end <= period.end);

/** 한눈에가 적는 때. 비슷한 달의 글이 없으면 글이 말하는 한 달만 적습니다. */
function writtenPeriods(kind: "good" | "caution", { good, caution }: Glance): readonly Period[] {
  return kind === "caution" ? caution.periods ?? ownPeriod(caution) : (good.similar && good.periods) ?? ownPeriod(good);
}

export type MonthTone = "good" | "fair" | "neutral" | "caution";

/** 달 하나의 표시. 한눈에, 열두 달, 첫 화면의 견본, 파일이 모두 이 값을 씁니다(AQ12-R7). */
export function monthTone(month: Month, glance: Glance | undefined): MonthTone {
  if (month.flow !== "good") return month.flow;
  return glance !== undefined && within(month, writtenPeriods("good", glance)) ? "good" : "fair";
}

const TONE_KEYS = { good: "best", fair: "good", neutral: "neutral", caution: "caution" } as const;
/** 가장 힘이 붙는 달, 힘이 붙는 달, 무난한 달, 조심할 달 */
export const toneText = (tone: MonthTone) => t(`toss-report.month.flow.label.${TONE_KEYS[tone]}`);

/** 좋거나 조심할 달 가운데 한눈에가 적지 않은 달 */
const unwritten = (kind: "good" | "caution", glance: Glance, months: readonly Month[]) => months.filter((month) => month.flow === kind && !within(month, writtenPeriods(kind, glance)));

/** 한눈에가 적는 때와 그 이름. 좋은 쪽은 적을 달이 없을 때만, 조심할 쪽은 둘 이상을 빠짐없이 적었을 때 "가장"이 아닙니다(AQ12-R6, R7). */
export function glanceTime(kind: "good" | "caution", glance: Glance, months: readonly Month[]): GlanceTime {
  const periods = writtenPeriods(kind, glance);
  const count = months.filter((month) => within(month, periods)).length;
  const isMost = count === 1 || (count > 0 && (kind === "good" || unwritten(kind, glance, months).some(({ past }) => past !== true)));
  return { label: t(`toss-report.glance.item.label.${kind}${isMost ? "" : "Many"}`), periods };
}

/** 남은 달에 좋은 달이 없을 때 대신 보일, 남은 날 가운데 가장 좋은 날(AQ11-R1) */
export function bestDayInstead({ glance, specialDays: { best } }: NewYearReport): string | undefined {
  return glance?.good.passed === undefined ? undefined : best?.date;
}

function Item({ chapter, label, children }: { readonly chapter: "good" | "caution" | "remember"; readonly label: string; readonly children: ReactNode }) {
  return (
    <div>
      <ChapterSheep chapter={chapter} />
      <div>
        {chapter === "remember" ? <p className="tone small">{label}</p> : <p className="name small"><Sign tone={chapter}>{label}</Sign></p>}
        {children}
      </div>
    </div>
  );
}

function MonthName({ period, months }: { readonly period: Period; readonly months: readonly Month[] }) {
  return <p className="big">{monthNames(period, months)}<SpokenPause /><small><PeriodTitle period={period} /></small></p>;
}

interface GlanceProps {
  readonly glance: Glance;
  readonly report: NewYearReport;
  readonly today: string;
}

/** 칸은 칠했지만 위의 글이 적지 않은 달. 이름과 달만 한 줄로 적습니다. */
function MoreMonths({ kind, glance, report: { months }, today }: GlanceProps & { readonly kind: "good" | "caution" }) {
  const tone = kind === "good" ? "fair" : kind;
  const left = unwritten(kind, glance, months).filter((month) => !isOver(month, today));
  return left.length > 0 && (
    <div className="glance-more">
      <p className="name small"><Sign tone={tone}>{toneText(tone)} <span>{left.map(({ start }) => monthTitle(start.slice(0, 7))).join(", ")}</span></Sign></p>
    </div>
  );
}

/** 비슷하게 좋은 달은 저마다 글이 있어, 이어져도 묶지 않고 날짜 순서로 놓습니다. */
export function GoodItem({ glance, report, today }: GlanceProps) {
  const { good } = glance;
  const { months } = report;
  const bestDay = bestDayInstead(report);
  if (bestDay !== undefined && good.passed !== undefined) {
    return (
      <Item chapter="good" label={t("toss-report.glance.item.label.bestDay")}>
        <p className="big">{dayText(bestDay)}<SpokenPause /><small>{weekdayName(bestDay)}</small></p>
        <p className="small quiet">{t("toss-report.glance.item.label.passed")} {monthNames(good.passed, months)}, {periodText(good.passed)}</p>
        <p className="name">{plain(good.text)}</p>
      </Item>
    );
  }
  const similar = good.similar?.months ?? [];
  const rows = [...ownPeriod(good).map((period) => ({ ...period, text: good.text })), ...similar].sort((a, b) => a.start.localeCompare(b.start));
  return (
    <Item chapter="good" label={glanceTime("good", glance, months).label}>
      {good.similar !== undefined && <p className="small">{plain(good.similar.text)}</p>}
      {rows.map((row) => <Fragment key={row.start}><MonthName period={row} months={months} /><p className="name">{plain(row.text)}</p></Fragment>)}
      {/* 그런 달이 없으면 달 이름 없이 글만 둡니다. 없다는 말은 그 글에 있습니다. */}
      {rows.length === 0 && <p className="name">{plain(good.text)}</p>}
      <MoreMonths kind="good" glance={glance} report={report} today={today} />
    </Item>
  );
}

/** 조심할 때가 떨어진 둘이면 기간마다, 그 안에 드는 달의 글이 있습니다(AQ13-R2). 아니면 글은 하나입니다. */
function CautionPeriods({ caution, periods, months }: { readonly caution: GlanceCaution; readonly periods: readonly Period[]; readonly months: readonly Month[] }) {
  const { similar } = caution;
  const names = periods.map((period) => <MonthName key={period.start} period={period} months={months} />);
  if (similar === undefined) return <>{names}<p className="name">{plain(caution.text)}</p></>;
  const written = [...ownPeriod(caution).map((period) => ({ ...period, text: caution.text })), ...similar.months];
  return (
    <>
      <p className="small">{plain(similar.text)}</p>
      {periods.map((period, index) => {
        const month = written.find((one) => within(one, [period]));
        return <Fragment key={period.start}>{names[index]}{month !== undefined && <p className="name">{plain(month.text)}</p>}</Fragment>;
      })}
    </>
  );
}

export function CautionItem({ glance, report, today }: GlanceProps) {
  const { months } = report;
  const { label, periods } = glanceTime("caution", glance, months);
  return (
    <Item chapter="caution" label={label}>
      <CautionPeriods caution={glance.caution} periods={periods} months={months} />
      {periods.length > 0 && <MoreMonths kind="caution" glance={glance} report={report} today={today} />}
    </Item>
  );
}

export function RememberItem({ glance }: Pick<GlanceProps, "glance">) {
  return <Item chapter="remember" label={t("toss-report.glance.item.label.remember")}><p className="name">{plain(glance.remember)}</p></Item>;
}

/** 이미 끝난 달에는 표시가 없습니다. */
export function ToneCells({ report: { glance, months }, today }: Omit<GlanceProps, "glance">) {
  return <MonthCells months={months} today={today} toneOf={(month) => (isOver(month, today) ? undefined : monthTone(month, glance))} />;
}

export function GlanceRows(props: GlanceProps) {
  return <div className="glance"><GoodItem {...props} /><CautionItem {...props} /><RememberItem {...props} /></div>;
}

export function GlanceTitle() {
  return <h2 className="big">{t("toss-report.glance.section.head")}</h2>;
}
