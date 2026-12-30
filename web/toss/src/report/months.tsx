// 열두 달: 달을 고르면 그달의 글이 바로 아래에 나옵니다. 지나온 달은 남은 달 뒤에 모읍니다.
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { monthProp } from "../stickers/props.ts";
import { Stickers } from "../stickers/stickers.tsx";
import { ChapterSheep, Head } from "./band.tsx";
import { NumberedDays } from "./calendar.tsx";
import { FlowMark } from "./lines.tsx";
import { PeriodTitle, Read, Section } from "./text.tsx";
import type { Day, Month, NewYearReport } from "./types.ts";
import { monthOf, periodText, pillarText, plain } from "./words.ts";

/** 오늘이 든 달. 이 해가 아니면 첫 달입니다. */
export function monthIndexOf(months: readonly Month[], today: string): number {
  return Math.max(0, months.findIndex(({ start, end }) => start <= today && today <= end));
}

const FLOWS = ["good", "caution"] as const;
const flowText = (flow: Month["flow"]) => t(`toss-report.month.flow.label.${flow}`);
const isPast = ({ past }: Month) => past === true;

/** 남은 달을 먼저, 지나온 달을 뒤에 */
export function remainingFirst(months: readonly Month[]): readonly Month[] {
  return [...months.filter((month) => !isPast(month)), ...months.filter(isPast)];
}

/** 주제에서 꼽은 달과 열두 달의 흐름이 다르면, 둘의 기준이 다르다고 알립니다. */
export function topicsDiffer({ topics, months }: NewYearReport): boolean {
  return topics.some(({ notableMonths }) => notableMonths.some(({ kind, start }) => months.find((month) => month.start === start)?.flow !== kind));
}

export function MonthsHead({ children }: { readonly children?: ReactNode }) {
  return (
    <Head cut="months" sheep={<ChapterSheep chapter="months" />}>
      <h2 className="big" id="months-title">{t("toss-report.month.section.head")}</h2>
      {children}
    </Head>
  );
}

export function MonthHead({ month }: { readonly month: Month }) {
  return (
    <div className="month-head">
      <div>
        {isPast(month) ? <p className="small quiet">{t("toss-report.month.past.label")}</p> : <p className="tone small"><FlowMark flow={month.flow} />{flowText(month.flow)}</p>}
        <h3 className="big"><PeriodTitle period={month} /></h3>
        <p className="small quiet">{t("toss-report.month.item.title", { pillar: pillarText(month.pillar) })}</p>
      </div>
      <Stickers picture={{ kind: "alone", prop: monthProp(month.start) }} moving={false} />
    </div>
  );
}

/** 달의 만남. 풀이와 다른 이야기라 작은 글입니다. 지나온 달에는 내지 않습니다(AQ10-R5). */
export function MonthMeeting({ month }: { readonly month: Month }) {
  const { meeting } = month;
  if (meeting === undefined || isPast(month)) return null;
  return <p className="small quiet">{plain(meeting.text)}</p>;
}

export function FlowKey() {
  return <p className="key">{FLOWS.map((flow) => <span key={flow}><FlowMark flow={flow} />{flowText(flow)}</span>)}</p>;
}

export function MonthsPart({ report, days, today }: { readonly report: NewYearReport; readonly days: readonly Day[]; readonly today: string }) {
  const { months } = report;
  const [picked, setPicked] = useState(() => monthIndexOf(months, today));
  const text = useRef<HTMLDivElement>(null);
  const month = months[picked];
  /** 글 끝의 버튼으로 넘기면 새 글의 처음부터 보이게 합니다. */
  const turnTo = (index: number) => {
    setPicked(index);
    text.current?.scrollIntoView();
  };
  const button = (each: Month) => {
    const index = months.indexOf(each);
    const label = isPast(each) ? t("toss-report.month.past.label") : flowText(each.flow);
    return (
      <button key={each.start} type="button" className={each.flow} aria-pressed={index === picked} aria-label={`${periodText(each)}, ${label}`} onClick={() => { setPicked(index); }}>
        {!isPast(each) && <i className="bar" style={{ "--k": index } as CSSProperties} />}{monthOf(each.start)}월
      </button>
    );
  };
  const past = months.filter(isPast);
  return (
    <Section id="months">
      <MonthsHead><p className="small">{t("toss-report.month.pick.note")}</p></MonthsHead>
      <div className="text">
        <div className="pick" role="group" aria-labelledby="months-title">{months.filter((each) => !isPast(each)).map(button)}</div>
        {past.length > 0 && (
          <>
            <p className="small quiet" id="months-past">{t("toss-report.month.past.label")}</p>
            <div className="pick gone" role="group" aria-labelledby="months-past">{past.map(button)}</div>
          </>
        )}
        <FlowKey />
        {topicsDiffer(report) && <p className="small quiet">{t("toss-report.month.basis.note")}</p>}
      </div>
      {month !== undefined && (
        <div className="text" id="month" ref={text} aria-live="polite">
          <MonthHead month={month} />
          <div><Read text={month.text} /></div>
          <MonthMeeting month={month} />
          <NumberedDays days={days.filter(({ date }) => month.start <= date && date <= month.end)} />
          <div className="turn">
            <button type="button" disabled={picked === 0} onClick={() => { turnTo(picked - 1); }}>{t("toss-report.month.prev.cta")}</button>
            <button type="button" disabled={picked === months.length - 1} onClick={() => { turnTo(picked + 1); }}>{t("toss-report.month.next.cta")}</button>
          </div>
        </div>
      )}
    </Section>
  );
}
