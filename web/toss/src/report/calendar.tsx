// 한 해를 한 장에. 등급이나 이름표를 누르면 그 날만 남습니다.
import { useState } from "react";
import { t } from "../copy/ko.ts";
import { LevelMark, YearSheet } from "./lines.tsx";
import { Read, Section } from "./text.tsx";
import type { Day, LuckLevel, NewYearReport, ReportTag, SpecialDays } from "./types.ts";
import { dayNumber, groupByMonth, monthTitle, plain, weekdayOf } from "./words.ts";

const LEVELS = [["very_good", "veryGood"], ["good", "good"], ["neutral", "neutral"], ["caution", "caution"]] as const satisfies readonly (readonly [LuckLevel, string])[];
const levelText = (level: LuckLevel, n: number | string) => t(`toss-report.calendar.legend.label.${LEVELS.find(([name]) => name === level)?.[1] ?? "neutral"}`, { n });
/** 화면 낭독기로 읽어 줄 등급. 무난한 날은 건너뜁니다. */
const SPOKEN: readonly LuckLevel[] = ["very_good", "good", "caution"];
const WEEKDAYS = [..."일월화수목금토"];

function spokenDays(days: readonly Day[]): string {
  return SPOKEN.flatMap((level) => {
    const numbers = days.filter(({ luckLevel }) => luckLevel === level).map(dayNumber);
    return numbers.length === 0 ? [] : [levelText(level, numbers.join(", "))];
  }).join(". ");
}

/** 날짜가 보이는 달력 */
export function NumberedDays({ days }: { readonly days: readonly Day[] }) {
  const [first] = days;
  if (first === undefined) return null;
  return (
    <div className="days7" aria-hidden="true">
      {WEEKDAYS.map((name) => <small key={name}>{name}</small>)}
      {Array.from({ length: weekdayOf(first.date) }, (_, index) => <b key={index} />)}
      {days.map((day) => <span key={day.date} className={`d-${day.luckLevel}`}>{dayNumber(day)}</span>)}
    </div>
  );
}

export function LevelCounts({ counts }: { readonly counts: NewYearReport["calendar"]["counts"] }) {
  return <p className="facts small">{LEVELS.map(([level, key]) => <span key={level}>{levelText(level, counts[key])}</span>)}</p>;
}

export function SameNameDay({ day }: { readonly day: NonNullable<SpecialDays["sameName"]> }) {
  return <div className="when-row"><p className="name">{t("toss-report.special.jeongmi.title")}</p><p className="rest">{plain(day.text)}</p></div>;
}

/** 이름표의 날. 한 해 내내이거나 날을 다 모르면 달력에서 고를 수 없어 null입니다. */
function daysOfTag({ period, allDates }: ReportTag): ((day: Day) => boolean) | null {
  if (period !== undefined) return ({ date }) => period.start <= date && date <= period.end;
  if (allDates === undefined || allDates.length === 0) return null;
  return ({ date }) => allDates.includes(date);
}

interface Mark {
  readonly key: string;
  readonly label: string;
  readonly level?: LuckLevel;
  readonly has: (day: Day) => boolean;
}

function marksOf({ calendar: { counts } }: NewYearReport, tags: readonly ReportTag[]): readonly Mark[] {
  return [
    ...LEVELS.map(([level, key]): Mark => ({ key: level, label: levelText(level, counts[key]), level, has: ({ luckLevel }) => luckLevel === level })),
    ...tags.flatMap((tag): Mark[] => {
      const has = daysOfTag(tag);
      return has === null ? [] : [{ key: `tag-${tag.kind}`, label: plain(tag.title), has }];
    }),
  ];
}

export function CalendarPart({ report, tags }: { readonly report: NewYearReport; readonly tags: readonly ReportTag[] }) {
  const { calendar: { text, days }, specialDays: { sameName } } = report;
  const [picked, setPicked] = useState<string | null>(null);
  const marks = marksOf(report, tags);
  return (
    <Section id="calendar">
      <div className="text">
        <h2 className="big">{t("toss-report.calendar.section.head")}</h2>
        <div><Read text={text} /></div>
        <div className="marks">
          {marks.map(({ key, label, level }) => (
            <button key={key} type="button" aria-pressed={key === picked} onClick={() => { setPicked(key === picked ? null : key); }}>
              {level !== undefined && <LevelMark level={level} />}{label}
            </button>
          ))}
        </div>
        <YearSheet days={days} lit={marks.find(({ key }) => key === picked)?.has ?? null} />
        <ul className="spoken">
          {groupByMonth(days).map(({ key, days: month }) => <li key={key}>{monthTitle(key)}. {spokenDays(month)}</li>)}
        </ul>
        {sameName !== undefined && <SameNameDay day={sameName} />}
      </div>
    </Section>
  );
}
