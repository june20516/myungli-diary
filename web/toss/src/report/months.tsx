// 열두 달: 달을 고르면 그달의 글이 바로 아래에 나옵니다. 남은 달이 적으면 모두 펼치고, 지나온 달은 그 뒤에 작게 모읍니다.
import { useRef, useState, type ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { monthProp } from "../stickers/props.ts";
import { Stickers } from "../stickers/stickers.tsx";
import { ChapterSheep, Head } from "./band.tsx";
import { NumberedDays, SpokenLevels } from "./calendar.tsx";
import { Sign, ToneKey, isOver } from "./cells.tsx";
import { monthTone, toneText, type MonthTone } from "./glance.tsx";
import { DaysOfMonth } from "./overview.tsx";
import type { SpecialItem } from "./special.tsx";
import { PeriodTitle, Read, Section } from "./text.tsx";
import type { Day, Glance, Month, NewYearReport, RenderedText } from "./types.ts";
import { dayNumber, isNextYear, monthOf, periodText, pillarText, plain, yearOf } from "./words.ts";

/** 오늘이 든 달. 이 해가 아니면 첫 달입니다. */
export function monthIndexOf(months: readonly Month[], today: string): number {
  return Math.max(0, months.findIndex(({ start, end }) => start <= today && today <= end));
}

const isPast = ({ past }: Month) => past === true;

/** 남은 달과 지나온 달을 가릅니다. 지나온 달은 남은 달의 글이 모두 끝난 뒤에 모읍니다. */
export function splitMonths(months: readonly Month[]): { readonly ahead: readonly Month[]; readonly past: readonly Month[] } {
  return { ahead: months.filter((month) => !isPast(month)), past: months.filter(isPast) };
}

export function MonthsHead({ children }: { readonly children?: ReactNode }) {
  return (
    <Head cut="months" sheep={<ChapterSheep chapter="months" />}>
      <h2 className="big" id="months-title">{t("toss-report.month.section.head")}</h2>
      {children}
    </Head>
  );
}

export function MonthHead({ month, glance }: { readonly month: Month; readonly glance: Glance | undefined }) {
  const tone = monthTone(month, glance);
  return (
    <div className="month-head">
      <div>
        <p className="name small"><Sign tone={tone}>{toneText(tone)}</Sign></p>
        <h3 className="big"><PeriodTitle period={month} /></h3>
        <p className="small quiet">{t("toss-report.month.item.title", { pillar: pillarText(month.pillar) })}</p>
      </div>
      <Stickers picture={{ kind: "alone", prop: monthProp(month.start) }} moving={false} />
    </div>
  );
}

/** 달의 만남. 풀이와 다른 이야기라 작은 글입니다. */
export function MonthMeeting({ month }: { readonly month: Month }) {
  const { meeting } = month;
  return meeting !== undefined && <p className="small quiet">{plain(meeting.text)}</p>;
}

/** 남은 달의 머리글. 늦게 산 사람에게만 있습니다. */
export function AheadText({ report: { monthsAhead } }: { readonly report: NewYearReport }) {
  return monthsAhead !== undefined && <div><Read text={monthsAhead} /></div>;
}

export function PastTitle({ look }: { readonly look: "name" | "big" }) {
  return <h3 className={look} id="months-past">{t("toss-report.month.past.label")}</h3>;
}

/** 지나온 달 하나: 기간과 돌아보는 글만 있습니다. */
export function PastMonth({ month }: { readonly month: Month }) {
  return <div className="past-month"><p className="name">{periodText(month)}</p><Read text={month.text} /></div>;
}

function MonthRead({ month, glance, days, special, withKey }: { readonly month: Month; readonly glance: Glance | undefined; readonly days: readonly Day[]; readonly special: readonly SpecialItem[]; readonly withKey: boolean }) {
  const ours = days.filter(({ date }) => month.start <= date && date <= month.end);
  return (
    <>
      <MonthHead month={month} glance={glance} />
      <div><Read text={month.text} /></div>
      <MonthMeeting month={month} />
      <NumberedDays days={ours} special={special} />
      <SpokenLevels days={ours} />
      {withKey && <ToneKey of="days" />}
      <DaysOfMonth items={special} period={month} />
    </>
  );
}

/** 사주의 달은 1일에 시작하지 않아, 며칠부터인지 함께 적습니다. */
function MonthButton({ month, tone, label, pressed, onPick }: { readonly month: Month; readonly tone?: MonthTone; readonly label: string; readonly pressed: boolean; readonly onPick: () => void }) {
  return (
    <button type="button" className={tone} aria-pressed={pressed} aria-label={`${periodText(month)}, ${label}`} onClick={onPick}>
      {isNextYear(month.start) && <small>{yearOf(month.start)}년</small>}
      {monthOf(month.start)}월
      <small>{t("toss-report.month.start.label", { d: dayNumber({ date: month.start }) })}</small>
    </button>
  );
}

/** 색은 한눈에의 칸과 같아, 오늘보다 먼저 끝난 달에는 없습니다. 이름은 그대로 읽습니다. */
function MonthPicker({ months, glance, today, picked, onPick }: { readonly months: readonly Month[]; readonly glance: Glance | undefined; readonly today: string; readonly picked: number; readonly onPick: (index: number) => void }) {
  return (
    <div className="pick months12" role="group" aria-labelledby="months-title">
      {months.map((month, index) => {
        const tone = monthTone(month, glance);
        return <MonthButton key={month.start} month={month} tone={isOver(month, today) ? "neutral" : tone} label={toneText(tone)} pressed={index === picked} onPick={() => { onPick(index); }} />;
      })}
    </div>
  );
}

/** 고른 달 하나와, 앞뒤 달로 넘기는 버튼 */
function PickedMonth({ months, glance, days, special, picked, onPick }: { readonly months: readonly Month[]; readonly glance: Glance | undefined; readonly days: readonly Day[]; readonly special: readonly SpecialItem[]; readonly picked: number; readonly onPick: (index: number) => void }) {
  const text = useRef<HTMLDivElement>(null);
  /** 글 끝의 버튼으로 넘기면 새 글의 처음부터 보이게 합니다. */
  const turnTo = (index: number) => {
    onPick(index);
    text.current?.scrollIntoView();
  };
  const month = months[picked];
  return month !== undefined && (
    <div className="text" id="month" ref={text} aria-live="polite">
      <MonthRead month={month} glance={glance} days={days} special={special} withKey />
      <div className="turn">
        <button type="button" disabled={picked === 0} onClick={() => { turnTo(picked - 1); }}>{t("toss-report.month.prev.cta")}</button>
        <button type="button" disabled={picked === months.length - 1} onClick={() => { turnTo(picked + 1); }}>{t("toss-report.month.next.cta")}</button>
      </div>
    </div>
  );
}

/** 처음에는 아무 달도 고르지 않습니다. */
function PastMonths({ months, closing }: { readonly months: readonly Month[]; readonly closing: RenderedText | undefined }) {
  const [picked, setPicked] = useState<Month | null>(null);
  return (
    <div className="text past-months">
      <PastTitle look="name" />
      <div className="pick gone" role="group" aria-labelledby="months-past">
        {months.map((month) => <MonthButton key={month.start} month={month} label={t("toss-report.month.past.label")} pressed={month === picked} onPick={() => { setPicked(month); }} />)}
      </div>
      <div id="past-month" aria-live="polite">{picked !== null && <PastMonth month={picked} />}</div>
      {closing !== undefined && <div><Read text={closing} /></div>}
    </div>
  );
}

/** 남은 달이 이보다 적으면 고르지 않고 모두 펼칩니다(V171). */
const PICK_FROM = 4;

export function MonthsPart({ report, special, today }: { readonly report: NewYearReport; readonly special: readonly SpecialItem[]; readonly today: string }) {
  const { glance, months, calendar: { days } } = report;
  const { ahead, past } = splitMonths(months);
  const [picked, setPicked] = useState(() => monthIndexOf(ahead, today));
  const picking = ahead.length >= PICK_FROM;
  return (
    <Section id="months">
      <MonthsHead>{picking && <p className="small">{t("toss-report.month.pick.note")}</p>}</MonthsHead>
      <div className="text">
        <AheadText report={report} />
        {picking && <><MonthPicker months={ahead} glance={glance} today={today} picked={picked} onPick={setPicked} /><ToneKey of="months" /></>}
      </div>
      {picking
        ? <PickedMonth months={ahead} glance={glance} days={days} special={special} picked={picked} onPick={setPicked} />
        : ahead.map((month, index) => <div key={month.start} className="text"><MonthRead month={month} glance={glance} days={days} special={special} withKey={index === 0} /></div>)}
      {past.length > 0 && <PastMonths months={past} closing={report.monthsPast} />}
    </Section>
  );
}
