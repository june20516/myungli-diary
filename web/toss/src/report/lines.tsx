// 선 하나가 하루인 그림들. 기준선 위로 길수록 잘 풀리는 날, 아래로 내려온 선은 조심할 날입니다.
import { memo, type CSSProperties } from "react";
import { BAR, barPlaces } from "./bar-places.ts";
import type { Day, LuckLevel, ReportTag } from "./types.ts";
import { dayNumber, groupByMonth, monthOf } from "./words.ts";

const DAYS = 366;
/** 등급마다 선의 [위 끝, 높이]. 기준선은 28이고 전체 높이는 44입니다. */
const LINE: Readonly<Record<LuckLevel, readonly [top: number, height: number]>> = { very_good: [2, 26], good: [14, 14], neutral: [26, 2], caution: [28, 14] };

/** 자라나는 차례(--k)와 자라나는 밑(--base) */
const growing = (order: number, base = "100%") => ({ "--k": order, "--base": base }) as CSSProperties;

function DayLine({ level, x, width, order = 0, lit = false }: { readonly level: LuckLevel; readonly x: number; readonly width: number; readonly order?: number; readonly lit?: boolean }) {
  const [top, height] = LINE[level];
  return <rect className={`day ${level}${lit ? " lit" : ""}`} x={x} y={top} width={width} height={height} style={growing(order, level === "caution" ? "0%" : "100%")} />;
}

const COVER_ROWS = [0, 1, 2] as const;
const ROW_DAYS = DAYS / COVER_ROWS.length;

/** 표지: 한 해를 세 줄로 */
export const YearLines = memo(function YearLines({ levels }: { readonly levels: readonly LuckLevel[] }) {
  return (
    <div className="night" aria-hidden="true">
      {COVER_ROWS.map((row) => (
        <svg key={row} className="lines" viewBox={`0 0 ${String(DAYS)} 44`} preserveAspectRatio="none" style={{ height: 84 }}>
          {levels.slice(row * ROW_DAYS, (row + 1) * ROW_DAYS).map((level, index) => <DayLine key={index} level={level} x={index * 3} width={1.9} order={row * 40 + index} />)}
        </svg>
      ))}
    </div>
  );
});

/** 등급을 아직 모르는 한 해 */
export const PLAIN_YEAR: readonly LuckLevel[] = Array.from({ length: DAYS }, () => "neutral");

/** 등급 버튼 앞의 작은 견본 */
export function LevelMark({ level }: { readonly level: LuckLevel }) {
  return <svg viewBox="0 0 8 44" preserveAspectRatio="none" aria-hidden="true"><DayLine level={level} x={0} width={8} /></svg>;
}

/** 366칸 한 장. 달마다 한 줄이고, lit이 있으면 그 날만 남습니다. */
export function YearSheet({ days, lit }: { readonly days: readonly Day[]; readonly lit: ((day: Day) => boolean) | null }) {
  return (
    <div className={lit === null ? "sheet366" : "sheet366 only"} aria-hidden="true">
      {groupByMonth(days).map(({ key, days: month }, row) => (
        <p key={key}>
          <span>{monthOf(`${key}-01`)}월</span>
          <svg className="lines" viewBox="0 0 310 44" preserveAspectRatio="none">
            {month.map((day) => <DayLine key={day.date} level={day.luckLevel} x={(dayNumber(day) - 1) * 10} width={7.5} order={row * 12} lit={lit?.(day) ?? false} />)}
          </svg>
        </p>
      ))}
    </div>
  );
}

const TAG_BASE = 78;
const WHOLE_LINES = 73;
const WHOLE_STEP = 5;
/** 글로 적지 않은 날의 막대 높이. 글로 적은 날은 TAG_BASE까지 섭니다. */
const PLAIN_HEIGHT = 52;

function Bar({ x, width, height, order }: { readonly x: number; readonly width: number; readonly height: number; readonly order: number }) {
  return <rect className="day" x={x} y={TAG_BASE - height} width={width} height={height} fill="currentColor" style={growing(order)} />;
}

/** 한 해 내내: 닷새에 막대 하나씩 채웁니다. 더 좋은 날이 따로 없어 높이가 모두 같습니다. */
function WholeYear() {
  return Array.from({ length: WHOLE_LINES }, (_, index) => <Bar key={index} x={index * WHOLE_STEP + 1} width={3} height={PLAIN_HEIGHT} order={index * 4} />);
}

function TagBars({ tag, days }: { readonly tag: ReportTag; readonly days: readonly Day[] }) {
  const at = (date: string) => days.findIndex((day) => day.date === date);
  if (tag.period !== undefined) {
    const { start, end } = tag.period;
    const lasting = days.filter(({ date }) => start <= date && date <= end).length;
    return <Bar x={days.findIndex(({ date }) => date >= start)} width={lasting} height={PLAIN_HEIGHT} order={0} />;
  }
  const dates = tag.allDates ?? tag.dates;
  if (dates.length === 0) return <WholeYear />;
  const places = barPlaces(dates.map(at));
  return dates.map((date, order) => <Bar key={date} x={places[order] ?? 0} width={BAR} height={tag.dates.includes(date) ? TAG_BASE : PLAIN_HEIGHT} order={order} />);
}

const SCALE_MONTHS = [2, 5, 8, 11, 2] as const;

/** 이름표의 한 해 띠. 드는 날이 켜지고 고른 날은 더 높습니다. */
export function TagLines({ tag, days }: { readonly tag: ReportTag; readonly days: readonly Day[] }) {
  return (
    <div aria-hidden="true">
      <svg className="lines tag-lines" viewBox={`0 0 ${String(DAYS)} 80`} preserveAspectRatio="none" style={{ height: 80 }}>
        <rect y={TAG_BASE} width={DAYS} height={2} fill="currentColor" />
        <TagBars tag={tag} days={days} />
      </svg>
      <p className="scale">{SCALE_MONTHS.map((month, index) => <span key={index}>{month}월</span>)}</p>
    </div>
  );
}
