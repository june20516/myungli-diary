// 한 해를 한눈에: 가장 힘낼 때, 조심할 때, 하나만 기억할 것. 늘 석 줄입니다(AQ10-S1).
import { Fragment, type ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { ChapterSheep } from "./band.tsx";
import { FlowMark } from "./lines.tsx";
import type { Glance, GlanceMonth, Month, NewYearReport, Period } from "./types.ts";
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

/** 함께 보일 때와 그 이름. 달이 하나일 때만 "가장"이라고 합니다(V171). 남은 달이 없을 때도 붙이지 않습니다. */
export function glanceTime(kind: "good" | "caution", glance: Glance, months: readonly Month[]): GlanceTime {
  const { good, caution } = glance;
  // 비슷한 달의 글이 없으면 글이 말하는 한 달만 보입니다.
  const together = kind === "caution" ? caution.periods : good.similar && good.periods;
  const periods = together ?? ownPeriod(glance[kind]);
  const count = months.filter(({ start, end }) => periods.some((period) => period.start <= start && end <= period.end)).length;
  return { label: t(`toss-report.glance.item.label.${kind}${count === 1 ? "" : "Many"}`), periods };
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
        <p className="tone small">{chapter !== "remember" && <FlowMark flow={chapter} />}{label}</p>
        {children}
      </div>
    </div>
  );
}

function MonthName({ period, months }: { readonly period: Period; readonly months: readonly Month[] }) {
  return <p className="big">{monthNames(period, months)}<small>{periodText(period)}</small></p>;
}

interface GlanceProps {
  readonly glance: Glance;
  readonly report: NewYearReport;
}

/** 비슷하게 좋은 달은 저마다 글이 있어, 이어져도 묶지 않고 날짜 순서로 놓습니다. */
export function GoodItem({ glance, report }: GlanceProps) {
  const { good } = glance;
  const { months } = report;
  const bestDay = bestDayInstead(report);
  if (bestDay !== undefined && good.passed !== undefined) {
    return (
      <Item chapter="good" label={t("toss-report.glance.item.label.bestDay")}>
        <p className="big">{dayText(bestDay)}<small>{weekdayName(bestDay)}</small></p>
        <p className="small quiet">{t("toss-report.glance.item.label.passed")} {monthNames(good.passed, months)}, {periodText(good.passed)}</p>
        <p className="name">{plain(good.text)}</p>
      </Item>
    );
  }
  const similar = good.similar?.months ?? [];
  const rows = [...ownPeriod(good).map((period) => ({ ...period, text: good.text })), ...similar].toSorted((a, b) => a.start.localeCompare(b.start));
  return (
    <Item chapter="good" label={glanceTime("good", glance, months).label}>
      {good.similar !== undefined && <p className="small">{plain(good.similar.text)}</p>}
      {rows.map((row) => <Fragment key={row.start}><MonthName period={row} months={months} /><p className="name">{plain(row.text)}</p></Fragment>)}
      {/* 그런 달이 없으면 달 이름 없이 글만 둡니다. 없다는 말은 그 글에 있습니다. */}
      {rows.length === 0 && <p className="name">{plain(good.text)}</p>}
    </Item>
  );
}

export function CautionItem({ glance, report: { months } }: GlanceProps) {
  const { label, periods } = glanceTime("caution", glance, months);
  return (
    <Item chapter="caution" label={label}>
      {periods.map((period) => <MonthName key={period.start} period={period} months={months} />)}
      <p className="name">{plain(glance.caution.text)}</p>
    </Item>
  );
}

export function RememberItem({ glance }: Pick<GlanceProps, "glance">) {
  return <Item chapter="remember" label={t("toss-report.glance.item.label.remember")}><p className="name">{plain(glance.remember)}</p></Item>;
}

export function GlanceRows({ glance, report }: GlanceProps) {
  return <div className="glance"><GoodItem glance={glance} report={report} /><CautionItem glance={glance} report={report} /><RememberItem glance={glance} /></div>;
}

export function GlanceTitle() {
  return <h2 className="big">{t("toss-report.glance.section.head")}</h2>;
}
