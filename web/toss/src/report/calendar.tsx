// 날짜로 찾기: 등급을 고르면 그 등급의 날짜와 요일이 달마다 나옵니다. 한 달의 날짜 달력도 여기 있습니다.
import { boardOf, rowsBetween } from "@design/web/toss/board/board.js";
import { useState } from "react";
import { t } from "../copy/ko.ts";
import { PropImage } from "../stickers/stickers.tsx";
import { ChapterSheep, Head } from "./band.tsx";
import { MonthPlace, PieceText, ShortDate } from "./board.tsx";
import { itemsOn, shortItems } from "./groups.ts";
import { Cell, LEVELS, LevelTone, MARKED, levelCount } from "./levels.tsx";
import { weekCells } from "./figures.ts";
import type { SpecialItem } from "./special.tsx";
import { Read, Section } from "./text.tsx";
import type { Day, LuckLevel, NewYearReport, SpecialDays } from "./types.ts";
import { stretchText } from "./when-words.ts";
import { madeOn } from "./when.ts";
import { dayNumber, groupByMonth, monthOf, monthTitle, plain } from "./words.ts";

const WEEKDAYS = [..."일월화수목금토"];

/** 낭독기로는 그달에 등급이 있는 날만 읽습니다. 무난한 날은 건너뜁니다. 사주의 달은 양력 두 달에 걸쳐 있어 달마다 이름을 붙입니다. */
export function SpokenLevels({ days }: { readonly days: readonly Day[] }) {
  const lines = MARKED.flatMap((level) => {
    const months = groupByMonth(days.filter(({ luckLevel }) => luckLevel === level));
    const dates = months.map((month) => `${monthTitle(month.key)} ${month.days.map(dayNumber).join(", ")}`);
    // "일"은 달이 끝날 때마다 붙고, 마지막 것은 이름의 글에 있습니다.
    return dates.length === 0 ? [] : [levelCount(level, dates.join("일, "))];
  });
  return <p className="spoken">{lines.join(". ")}</p>;
}

/** 뜻은 달력 아래의 목록(DaysOfMonth)에 있습니다. */
function DayProps({ items }: { readonly items: readonly SpecialItem[] }) {
  return items.length > 0 && <b className="props">{items.map(({ when, prop }) => prop !== undefined && <PropImage key={when.key} prop={prop} />)}</b>;
}

/** 날짜가 보이는 달력. from보다 앞선 날은 등급 없이 회색 숫자만 있고, 도중에 달이 바뀌는 날에는 달 이름이 붙습니다. special을 주면 그날의 소품이 숫자 아래에 놓입니다. */
export function NumberedDays({ days, from = "", special = [] }: { readonly days: readonly Day[]; readonly from?: string; readonly special?: readonly SpecialItem[] }) {
  const short = shortItems(special);
  const cells = weekCells(days, from);
  if (cells === null) return null;
  return (
    <div className="days7" aria-hidden="true">
      {WEEKDAYS.map((name) => <small key={name}>{name}</small>)}
      {Array.from({ length: cells.blanks }, (_, index) => <b key={index} />)}
      {cells.days.map(({ date, number, level }, index) => <span key={date} className={level === null ? "gone" : `d-${level}`}>{index > 0 && number === 1 && <small>{monthOf(date)}월</small>}{number}<DayProps items={itemsOn(short, date)} /></span>)}
    </div>
  );
}

export function CalendarHead() {
  return <Head cut="calendar" sheep={<ChapterSheep chapter="calendar" />}><h2 className="big">{t("toss-report.calendar.section.head")}</h2></Head>;
}

/** 파일의 날 수 넷. 달력의 범례를 겸합니다. */
export function LevelCounts({ counts }: { readonly counts: NewYearReport["calendar"]["counts"] }) {
  return <p className="facts small">{LEVELS.map(([level, key]) => <span key={level}><Cell level={level} />{levelCount(level, counts[key])}</span>)}</p>;
}

/** 조심할 날이 무슨 뜻인지 */
export function CautionNote() {
  return <p className="small quiet">{t("toss-report.calendar.caution.note")}</p>;
}

export function SameNameDay({ day }: { readonly day: NonNullable<SpecialDays["sameName"]> }) {
  return (
    <div className="when-row">
      <p className="name">{t("toss-report.special.jeongmi.title")}</p>
      <LevelTone level={day.luckLevel} />
      <p className="rest">{plain(day.text)}</p>
    </div>
  );
}

/** 등급마다 날짜와 요일. 특별한 날과 같은 열두 달 판이고, 등급의 색은 단추에만 있습니다. */
function GradeBoard({ dates, from, today }: { readonly dates: readonly string[]; readonly from: string; readonly today: string }) {
  const months = rowsBetween(boardOf(from, [{ id: "grade", runs: dates.map((date) => ({ start: date, end: date })) }]));
  return (
    <div className="board grades">
      {months.map((month) => (
        <MonthPlace key={month.key} month={month}>
          <div className="grade-days">{month.pieces.map((piece) => <span key={piece.start} className={piece.end < today ? "past" : undefined}><ShortDate spoken={stretchText(piece)}><PieceText piece={piece} /></ShortDate></span>)}</div>
        </MonthPlace>
      ))}
    </div>
  );
}

/** "아주 잘 풀림 42일"을 표시와 이름, 수의 두 줄로 */
function GradeLines({ level, count }: { readonly level: LuckLevel; readonly count: number }) {
  const text = levelCount(level, count);
  const space = text.lastIndexOf(" ");
  return <><span><Cell level={level} />{text.slice(0, space)}</span><small>{text.slice(space + 1)}</small></>;
}

/** 등급 하나는 늘 골라져 있습니다. 수와 날짜는 모두 만든 날부터 세고, 남은 날이 없는 등급은 단추도 없습니다. */
export function CalendarPart({ report, today }: { readonly report: NewYearReport; readonly today: string }) {
  const { calendar: { text, days, counts }, specialDays: { sameName } } = report;
  const grades = LEVELS.flatMap(([level, key]) => (level === "neutral" || counts[key] === 0 ? [] : [{ level, count: counts[key] }]));
  const [picked, setPicked] = useState(grades[0]?.level);
  const from = madeOn(report);
  const dates = days.filter(({ date, luckLevel }) => luckLevel === picked && date >= from).map(({ date }) => date);
  return (
    <Section id="calendar">
      <CalendarHead />
      <div className="text">
        <div><Read text={text} /></div>
        {picked !== undefined && (
          <>
            <div className="views three">
              {grades.map(({ level, count }) => (
                <button key={level} type="button" aria-pressed={level === picked} onClick={() => { setPicked(level); }}><GradeLines level={level} count={count} /></button>
              ))}
            </div>
            <div id="grade" aria-live="polite">
              <GradeBoard dates={dates} from={from} today={today} />
              {picked === "caution" && <CautionNote />}
            </div>
          </>
        )}
        {sameName !== undefined && <SameNameDay day={sameName} />}
      </div>
    </Section>
  );
}
