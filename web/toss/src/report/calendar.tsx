// 한 해를 한 장에. 등급이나 특별한 날을 누르면 그 날만 남고, 날짜가 글로도 나옵니다.
import { t } from "../copy/ko.ts";
import { imageUrl } from "../stickers/images.ts";
import { BEST_PROP, PROMISE_PROP, TRIP_PROP, propOf } from "../stickers/props.ts";
import { CALENDAR_GROUND, ChapterSheep, Head } from "./band.tsx";
import { LEVELS, LevelTone, levelCount } from "./levels.tsx";
import { LevelMark, YearSheet } from "./lines.tsx";
import { bestTitle } from "./special.tsx";
import { datesOfTag } from "./tags.ts";
import { Read, Section } from "./text.tsx";
import type { Day, LuckLevel, NewYearReport, ReportTag, SpecialDays } from "./types.ts";
import { datesWithin, dayNumber, groupByMonth, monthTitle, plain, weekdayOf } from "./words.ts";

/** 화면 낭독기로 읽어 줄 등급. 무난한 날은 건너뜁니다. */
const SPOKEN: readonly LuckLevel[] = ["very_good", "good", "caution"];
const WEEKDAYS = [..."일월화수목금토"];

function spokenDays(days: readonly Day[]): string {
  return SPOKEN.flatMap((level) => {
    const numbers = days.filter(({ luckLevel }) => luckLevel === level).map(dayNumber);
    return numbers.length === 0 ? [] : [levelCount(level, numbers.join(", "))];
  }).join(". ");
}

/** 날짜가 보이는 달력. from보다 앞선 날은 등급 없이 회색 숫자만 있습니다. */
export function NumberedDays({ days, from = "" }: { readonly days: readonly Day[]; readonly from?: string }) {
  const [first] = days;
  if (first === undefined) return null;
  return (
    <div className="days7" aria-hidden="true">
      {WEEKDAYS.map((name) => <small key={name}>{name}</small>)}
      {Array.from({ length: weekdayOf(first.date) }, (_, index) => <b key={index} />)}
      {days.map((day) => <span key={day.date} className={day.date < from ? "gone" : `d-${day.luckLevel}`}>{dayNumber(day)}</span>)}
    </div>
  );
}

export function CalendarHead() {
  return <Head ground={CALENDAR_GROUND} sheep={<ChapterSheep chapter="calendar" />}><h2 className="big">{t("toss-report.calendar.section.head")}</h2></Head>;
}

export function LevelCounts({ counts }: { readonly counts: NewYearReport["calendar"]["counts"] }) {
  return <p className="facts small">{LEVELS.map(([level, key]) => <span key={level}><LevelMark level={level} />{levelCount(level, counts[key])}</span>)}</p>;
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

/** 날짜를 달마다 한 줄로 모두 적습니다. */
export function FoundDates({ dates }: { readonly dates: readonly string[] }) {
  return (
    <div className="found">
      {groupByMonth(dates.map((date) => ({ date }))).map(({ key, days }) => <p key={key}><span>{monthTitle(key)}</span><span>{days.map((day) => `${String(dayNumber(day))}일`).join(", ")}</span></p>)}
    </div>
  );
}

interface Mark {
  readonly key: string;
  readonly label: string;
  readonly dates: readonly string[];
}

/** 달력의 수는 만든 날부터 센 것이라, 고른 날도 그날부터입니다. */
function levelMarks({ calendar: { counts, countsFrom = "", days } }: NewYearReport): readonly (Mark & { readonly level: LuckLevel })[] {
  return LEVELS.map(([level, key]) => ({
    key: level, level, label: levelCount(level, counts[key]),
    dates: days.filter(({ date, luckLevel }) => luckLevel === level && date >= countsFrom).map(({ date }) => date),
  }));
}

export const tagKey = ({ kind }: ReportTag) => `tag-${kind}`;

function specialMarks({ calendar: { days }, specialDays: { best, trip, promise } }: NewYearReport, tags: readonly ReportTag[]): readonly (Mark & { readonly prop: string | undefined })[] {
  return [
    best && { key: "best", label: bestTitle(best), prop: BEST_PROP, dates: [best.date] },
    trip && { key: "trip", label: t("toss-report.special.travel.title"), prop: TRIP_PROP, dates: datesWithin(trip, days) },
    promise && { key: "promise", label: t("toss-report.special.promise.title"), prop: PROMISE_PROP, dates: promise.dates },
    ...tags.map((tag) => {
      const dates = datesOfTag(tag, days);
      return dates === null ? undefined : { key: tagKey(tag), label: plain(tag.title), prop: propOf(tag), dates };
    }),
  ].filter((mark) => mark !== undefined);
}

export function CalendarPart({ report, tags, today, picked, onPick }: {
  readonly report: NewYearReport;
  readonly tags: readonly ReportTag[];
  readonly today: string;
  readonly picked: string | null;
  readonly onPick: (key: string | null) => void;
}) {
  const { calendar: { text, days }, specialDays: { sameName } } = report;
  const levels = levelMarks(report);
  const specials = specialMarks(report, tags);
  const dates = [...levels, ...specials].find(({ key }) => key === picked)?.dates;
  const choice = (key: string) => ({ type: "button", "aria-pressed": key === picked, onClick: () => { onPick(key === picked ? null : key); } }) as const;
  return (
    <Section id="calendar">
      <CalendarHead />
      <div className="text">
        <div><Read text={text} /></div>
        <p className="small quiet">{t("toss-report.calendar.pick.note")}</p>
        <div className="marks">{levels.map(({ key, label, level }) => <button key={key} {...choice(key)}><LevelMark level={level} />{label}</button>)}</div>
        {specials.length > 0 && (
          <div className="marks">{specials.map(({ key, label, prop }) => <button key={key} {...choice(key)}>{prop !== undefined && <img src={imageUrl(prop)} alt="" />}{label}</button>)}</div>
        )}
        <div id="found" aria-live="polite">{dates !== undefined && <FoundDates dates={dates} />}</div>
        <YearSheet days={days} today={today} lit={dates === undefined ? null : new Set(dates)} />
        <ul className="spoken">
          {groupByMonth(days).map(({ key, days: month }) => <li key={key}>{monthTitle(key)}. {spokenDays(month)}</li>)}
        </ul>
        {sameName !== undefined && <SameNameDay day={sameName} />}
      </div>
    </Section>
  );
}
