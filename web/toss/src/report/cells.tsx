// 기간을 그리는 칸(design README "뜻이 하나인 색"). 칸 하나가 달이나 해이고, 이름 앞의 작은 칸이 범례를 겸합니다.
import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { decadeYears } from "./figures.ts";
import type { Daeun, Month, NotableMonth } from "./types.ts";
import { monthOf } from "./words.ts";

/** fair는 좋은 달 가운데 한눈에가 적지 않은 달입니다(AQ12-R7). 주제의 달은 한 해의 흐름과 다를 수 있어 먹색으로만 그립니다(AQ12-R11). */
export type Tone = "good" | "fair" | "caution" | `topic-${NotableMonth["kind"]}`;

/** 달 칸과 같은 모습의 작은 칸을 앞에 둔 이름. 무난한 달은 칸에 표시가 없어 이름만 적습니다. */
export function Sign({ tone, children }: { readonly tone: Tone | "neutral"; readonly children: ReactNode }) {
  return tone === "neutral" ? children : <span className="sign"><MonthSign tone={tone} />{children}</span>;
}

export function MonthSign({ tone }: { readonly tone: Tone }) {
  return <i className={`month-sign ${tone}`} aria-hidden="true" />;
}

/** 달과 날이 함께 쓰는 범례 한 벌(AQ13) */
export function ToneKey() {
  return <p className="key small">{([["good", "best"], ["fair", "good"], ["caution", "caution"]] as const).map(([tone, key]) => <Sign key={tone} tone={tone}>{t(`toss-report.month.key.label.${key}`)}</Sign>)}</p>;
}

/** 리포트를 만들 때 이미 지났거나, 그 뒤로 끝난 달 */
export const isOver = ({ end, past }: Month, today: string) => past === true || end < today;

/** 달 띠: 막 위의 숫자 열둘이고, 말할 달만 스티커로 붙습니다. toneOf가 모습을 주지 않는 달은 빈 칸이고, today를 주면 끝난 달은 옅습니다. */
export function MonthCells({ months, toneOf, today }: { readonly months: readonly Month[]; readonly toneOf: (month: Month) => Tone | "neutral" | undefined; readonly today?: string }) {
  return (
    <div className="month-cells ribbon" aria-hidden="true">
      {months.map((month) => <i key={month.start} className={[toneOf(month) ?? "", ...(today !== undefined && isOver(month, today) ? ["gone"] : [])].join(" ")}>{monthOf(month.start)}</i>)}
    </div>
  );
}

/** 해 칸 열. 올해만 먹색이고 지난 해는 옅습니다. */
export function DecadeCells({ period }: { readonly period: NonNullable<Daeun["period"]> }) {
  return <div className="month-cells ribbon years" aria-hidden="true">{decadeYears(period).map(({ year, place }) => <i key={year} className={place}>{String(year).slice(2)}</i>)}</div>;
}
