import { t } from "../copy/ko.ts";
import { Part, Read } from "./text.tsx";
import type { Day, LuckLevel, YearCalendar } from "./types.ts";
import { monthOf, weekdayOf, yearOf } from "./words.ts";

const LEVEL_CLASS: Readonly<Record<LuckLevel, string>> = { very_good: "lv-a", good: "lv-b", neutral: "lv-c", caution: "lv-d" };
const LEGEND = { very_good: "veryGood", good: "good", neutral: "neutral", caution: "caution" } as const;
const legendText = (level: LuckLevel, n: number | string) => t(`toss-report.calendar.legend.label.${LEGEND[level]}`, { n });
/** 화면 낭독기로 읽어 줄 등급. 무난한 날은 건너뜁니다. */
const SPOKEN: readonly LuckLevel[] = ["very_good", "good", "caution"];
const LEVELS: readonly LuckLevel[] = ["very_good", "good", "neutral", "caution"];

const dayNumber = ({ date }: Day) => Number(date.slice(8));

export function groupByMonth(days: readonly Day[]): readonly (readonly Day[])[] {
  const months = new Map<string, Day[]>();
  for (const day of days) {
    const key = day.date.slice(0, 7);
    const month = months.get(key);
    if (month === undefined) months.set(key, [day]);
    else month.push(day);
  }
  return [...months.values()];
}

function spokenDays(days: readonly Day[]): string {
  return SPOKEN.flatMap((level) => {
    const numbers = days.filter(({ luckLevel }) => luckLevel === level).map(dayNumber);
    return numbers.length === 0 ? [] : [legendText(level, numbers.join(", "))];
  }).join(". ");
}

export function MonthGrid({ days }: { readonly days: readonly Day[] }) {
  const [first] = days;
  if (first === undefined) return null;
  const year = yearOf(first.date);
  return (
    <div>
      <h3 className="label">{year === 2027 ? "" : `${String(year)}년 `}{monthOf(first.date)}월</h3>
      <p className="spoken">{spokenDays(days)}</p>
      <div className="days" aria-hidden="true">
        {Array.from({ length: weekdayOf(first.date) }, (_, index) => <i key={`blank-${String(index)}`} />)}
        {days.map((day) => <span key={day.date} className={LEVEL_CLASS[day.luckLevel]}>{dayNumber(day)}</span>)}
      </div>
    </div>
  );
}

export function Legend({ counts }: { readonly counts: YearCalendar["counts"] }) {
  return (
    <ul className="legend">
      {LEVELS.map((level) => <li key={level}><i className={LEVEL_CLASS[level]} />{legendText(level, counts[LEGEND[level]])}</li>)}
    </ul>
  );
}

export function CalendarPart({ calendar: { text, counts, days } }: { readonly calendar: YearCalendar }) {
  return (
    <Part id="calendar" title={t("toss-report.calendar.section.head")}>
      <Read text={text} />
      <Legend counts={counts} />
      <div className="year">{groupByMonth(days).map((month) => <MonthGrid key={month[0]?.date} days={month} />)}</div>
    </Part>
  );
}
