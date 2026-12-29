// 열두 달: 달을 고르면 그달의 글이 바로 아래에 나옵니다.
import { useRef, useState, type CSSProperties } from "react";
import { t } from "../copy/ko.ts";
import { Band, MONTHS_GROUND } from "./band.tsx";
import { NumberedDays } from "./calendar.tsx";
import { Read, Section } from "./text.tsx";
import type { Day, Month } from "./types.ts";
import { monthOf, periodText, pillarText, plain } from "./words.ts";

/** 오늘이 든 달. 이 해가 아니면 첫 달입니다. */
export function monthIndexOf(months: readonly Month[], today: string): number {
  return Math.max(0, months.findIndex(({ start, end }) => start <= today && today <= end));
}

const flowText = ({ flow }: Month) => t(`toss-report.month.flow.label.${flow}`);

export function MonthHead({ month }: { readonly month: Month }) {
  return (
    <div>
      <p className="small quiet">{t("toss-report.month.item.title", { pillar: pillarText(month.pillar) })}, {flowText(month)}</p>
      <h3 className="big">{periodText(month)}</h3>
    </div>
  );
}

/** 달의 만남. 풀이와 다른 이야기라 작은 글입니다. */
export function MonthMeeting({ meeting }: { readonly meeting: NonNullable<Month["meeting"]> }) {
  return <p className="small quiet">{plain(meeting.text)}</p>;
}

export function MonthsPart({ months, days, today }: { readonly months: readonly Month[]; readonly days: readonly Day[]; readonly today: string }) {
  const [picked, setPicked] = useState(() => monthIndexOf(months, today));
  const text = useRef<HTMLDivElement>(null);
  const month = months[picked];
  /** 글 끝의 버튼으로 넘기면 새 글의 처음부터 보이게 합니다. */
  const turnTo = (index: number) => {
    setPicked(index);
    text.current?.scrollIntoView();
  };
  return (
    <Section id="months">
      <Band ground={MONTHS_GROUND}>
        <h2 className="big" id="months-title">{t("toss-report.month.section.head")}</h2>
        <p className="small">{t("toss-report.month.pick.note")}</p>
        <div className="pick" role="group" aria-labelledby="months-title">
          {months.map((each, index) => (
            <button key={each.start} type="button" className={each.flow} aria-pressed={index === picked} aria-label={`${periodText(each)}, ${flowText(each)}`} onClick={() => { setPicked(index); }}>
              <i style={{ "--k": index } as CSSProperties} />{monthOf(each.start)}
            </button>
          ))}
        </div>
      </Band>
      {month !== undefined && (
        <div className="text" id="month" ref={text} aria-live="polite">
          <MonthHead month={month} />
          <div><Read text={month.text} /></div>
          {month.meeting !== undefined && <MonthMeeting meeting={month.meeting} />}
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
