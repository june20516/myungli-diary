// 선 하나가 하루인 그림들. 기준선 위로 길수록 잘 풀리는 날, 아래로 내려온 선은 조심할 날입니다.
import { Fragment, memo, type CSSProperties } from "react";
import { BAR, barPlaces } from "./bar-places.ts";
import { periodsOf } from "./tags.ts";
import type { Day, LuckLevel, Month, ReportTag } from "./types.ts";
import { datesWithin, dayNumber, dayText, groupByMonth, isNextYear, monthOf, yearOf } from "./words.ts";

const DAYS = 366;
/** 등급마다 선의 [위 끝, 높이]. 기준선은 28이고 전체 높이는 44입니다. */
const LINE: Readonly<Record<LuckLevel, readonly [top: number, height: number]>> = { very_good: [2, 26], good: [14, 14], neutral: [26, 2], caution: [28, 14] };

/** 자라나는 차례(--k)와 자라나는 밑(--base) */
const growing = (order: number, base = "100%") => ({ "--k": order, "--base": base }) as CSSProperties;

function DayLine({ level, x, width, order = 0, look = "" }: { readonly level: LuckLevel; readonly x: number; readonly width: number; readonly order?: number; readonly look?: string }) {
  const [top, height] = LINE[level];
  return <rect className={`day ${level}${look}`} x={x} y={top} width={width} height={height} style={growing(order, level === "caution" ? "0%" : "100%")} />;
}

const COVER_ROWS = [0, 1, 2] as const;
const ROW_DAYS = DAYS / COVER_ROWS.length;

/** 한 해를 세 줄로. 줄마다 시작하는 날과 끝나는 날을 적습니다. */
export const YearLines = memo(function YearLines({ days }: { readonly days: readonly Day[] }) {
  return (
    <div aria-hidden="true">
      {COVER_ROWS.map((row) => {
        const line = days.slice(row * ROW_DAYS, (row + 1) * ROW_DAYS);
        const [first, last] = [line[0], line.at(-1)];
        return first !== undefined && last !== undefined && (
          <Fragment key={row}>
            <svg className="lines" viewBox={`0 0 ${String(DAYS)} 44`} preserveAspectRatio="none" style={{ height: 68 }}>
              {line.map(({ date, luckLevel }, index) => <DayLine key={date} level={luckLevel} x={index * 3} width={1.9} order={row * 40 + index} />)}
            </svg>
            <p className="scale quiet"><span>{dayText(first.date)}</span><span>{dayText(last.date)}</span></p>
          </Fragment>
        );
      })}
    </div>
  );
});

/** 이름 앞에 붙는 작은 표시. 등급의 색과 모양이 한 해의 선과 같습니다. */
export function LevelMark({ level }: { readonly level: LuckLevel }) {
  return <svg className="glyph" viewBox="0 0 8 44" preserveAspectRatio="none" aria-hidden="true"><DayLine level={level} x={0} width={8} /></svg>;
}

/** 달의 흐름도 하루와 같은 표시로 보입니다. */
const FLOW_LEVELS: Readonly<Record<Month["flow"], LuckLevel>> = { good: "very_good", neutral: "neutral", caution: "caution" };

export function FlowMark({ flow }: { readonly flow: Month["flow"] }) {
  return <LevelMark level={FLOW_LEVELS[flow]} />;
}

/** 챙길 것이 많은 달: 먹색 줄무늬 */
export function BusyMark() {
  return <svg className="glyph" viewBox="0 0 8 28" aria-hidden="true">{[4.5, 10.5, 16.5].map((y) => <rect key={y} y={y} width="8" height="3" fill="currentColor" />)}</svg>;
}

/** 달력 맨 위의 날짜 눈금 */
const TICKS = [1, 10, 20, 30] as const;
const CELL = 10;
const SHEET_WIDTH = 31 * CELL;
const cellLeft = (day: number) => (day - 1) * CELL;

/** 366칸 한 장. 달마다 한 줄이고, lit이 있으면 그 날에 테두리가 서고 나머지는 옅어집니다. */
export function YearSheet({ days, today, lit }: { readonly days: readonly Day[]; readonly today: string; readonly lit: ReadonlySet<string> | null }) {
  return (
    <div className={lit === null ? "sheet366" : "sheet366 only"} aria-hidden="true">
      <p className="rule"><span /><span>{TICKS.map((tick) => <b key={tick} style={{ "--at": ((cellLeft(tick) + 3.7) / SHEET_WIDTH) * 100 } as CSSProperties}>{tick}</b>)}</span></p>
      {groupByMonth(days).map(({ key, days: month }, row) => (
        <p key={key}>
          <span>{isNextYear(`${key}-01`) && <small>{yearOf(`${key}-01`)}년</small>}{monthOf(`${key}-01`)}월</span>
          <svg className="lines" viewBox={`0 0 ${String(SHEET_WIDTH)} 44`} preserveAspectRatio="none">
            {TICKS.map((tick) => <rect key={tick} className="tick" x={cellLeft(tick) + 3.2} width={1} height={44} />)}
            {month.map((day) => {
              const isLit = lit?.has(day.date) ?? false;
              const x = cellLeft(dayNumber(day));
              return (
                <Fragment key={day.date}>
                  <DayLine level={day.luckLevel} x={x} width={7.5} order={row * 12} look={`${day.date < today ? " past" : ""}${isLit ? " lit" : ""}`} />
                  {isLit && <rect className="hit lit" x={x - 0.6} width={8.7} height={44} />}
                </Fragment>
              );
            })}
          </svg>
        </p>
      ))}
    </div>
  );
}

const TAG_TOP = 26;
const TAG_BASE = 78;
const WHOLE_LINES = 73;
const WHOLE_STEP = 5;
const BAR_HEIGHT = 52;

/** 등급이 아니라 "그날"이므로 먹색이고 높이가 모두 같습니다. */
function Bar({ x, width, order }: { readonly x: number; readonly width: number; readonly order: number }) {
  return <rect className="day" x={x} y={TAG_TOP} width={width} height={BAR_HEIGHT} fill="currentColor" style={growing(order)} />;
}

/** 한 해 내내: 닷새에 막대 하나씩 채웁니다. */
function WholeYear() {
  return Array.from({ length: WHOLE_LINES }, (_, index) => <Bar key={index} x={index * WHOLE_STEP + 1} width={3} order={index * 4} />);
}

function TagBars({ tag, days }: { readonly tag: ReportTag; readonly days: readonly Day[] }) {
  if (tag.period !== undefined) {
    return periodsOf(tag).map((period, order) => <Bar key={period.start} x={days.findIndex(({ date }) => date >= period.start)} width={datesWithin(period, days).length} order={order} />);
  }
  const dates = tag.allDates ?? tag.dates;
  if (dates.length === 0) return <WholeYear />;
  const places = barPlaces(dates.map((date) => days.findIndex((day) => day.date === date)));
  return dates.map((date, order) => <Bar key={date} x={places[order] ?? 0} width={BAR} order={order} />);
}

const SCALE_MONTHS = [2, 5, 8, 11, 2] as const;

/** 이름표의 한 해 띠. 드는 날마다 막대 하나입니다. */
export function TagLines({ tag, days }: { readonly tag: ReportTag; readonly days: readonly Day[] }) {
  return (
    <div className="tag-lines" aria-hidden="true">
      <svg className="lines" viewBox={`0 ${String(TAG_TOP)} ${String(DAYS)} 54`} preserveAspectRatio="none" style={{ height: 44 }}>
        <rect y={TAG_BASE} width={DAYS} height={2} fill="currentColor" />
        <TagBars tag={tag} days={days} />
      </svg>
      <p className="scale">{SCALE_MONTHS.map((month, index) => <span key={index}>{month}월</span>)}</p>
    </div>
  );
}
