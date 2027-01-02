// 한 해를 한 장에. 등급이나 특별한 날을 누르면 그 날만 남고, 날짜가 글로도 나옵니다.
import { t } from "../copy/ko.ts";
import { imageUrl } from "../stickers/images.ts";
import { BEST_PROP, PROMISE_PROP, TRIP_PROP, propOf } from "../stickers/props.ts";
import { CALENDAR_GROUND, ChapterSheep, Head } from "./band.tsx";
import { FoundDates } from "./found-dates.tsx";
import { Cell, LEVELS, LevelTone, levelCount } from "./levels.tsx";
import { LevelMark, YearSheet } from "./lines.tsx";
import { weekCells } from "./figures.ts";
import { Read, Section } from "./text.tsx";
import type { Day, LuckLevel, NewYearReport, ReportTag, SpecialDays } from "./types.ts";
import { tagKey, type When } from "./when.ts";
import { datesWithin, dayNumber, groupByMonth, monthTitle, plain } from "./words.ts";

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
  const cells = weekCells(days, from);
  if (cells === null) return null;
  return (
    <div className="days7" aria-hidden="true">
      {WEEKDAYS.map((name) => <small key={name}>{name}</small>)}
      {Array.from({ length: cells.blanks }, (_, index) => <b key={index} />)}
      {cells.days.map(({ date, number, level }) => <span key={date} className={level === null ? "gone" : `d-${level}`}>{number}</span>)}
    </div>
  );
}

export function CalendarHead() {
  return <Head ground={CALENDAR_GROUND} sheep={<ChapterSheep chapter="calendar" />}><h2 className="big">{t("toss-report.calendar.section.head")}</h2></Head>;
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

/** 버튼의 차례와 소품. 한 해 내내이거나 고른 날만 알면 버튼이 없습니다. 첫째 때만 아는 기간은 그때를 켭니다. */
function specialMarks(whens: readonly When[], tags: readonly ReportTag[], days: readonly Day[]): readonly (Mark & { readonly prop: string | undefined })[] {
  const props = new Map([["best", BEST_PROP], ["trip", TRIP_PROP], ["promise", PROMISE_PROP], ...tags.map((tag) => [tagKey(tag), propOf(tag)] as const)]);
  const shown = whens.filter(({ span, isComplete }) => span === "periods" || (span === "days" && isComplete));
  const [ours, theirs] = [shown.filter(({ kind }) => kind !== "tag"), shown.filter(({ kind }) => kind === "tag")];
  return [...ours, ...theirs].map(({ key, title, stretches }) => ({ key, label: title, prop: props.get(key), dates: stretches.flatMap((stretch) => datesWithin(stretch, days)) }));
}

export function CalendarPart({ report, tags, whens, today, picked, onPick }: {
  readonly report: NewYearReport;
  readonly tags: readonly ReportTag[];
  readonly whens: readonly When[];
  readonly today: string;
  readonly picked: string | null;
  readonly onPick: (key: string | null) => void;
}) {
  const { calendar: { text, days }, specialDays: { sameName } } = report;
  const levels = levelMarks(report);
  const specials = specialMarks(whens, tags, days);
  const dates = [...levels, ...specials].find(({ key }) => key === picked)?.dates;
  const choice = (key: string) => ({ type: "button", "aria-pressed": key === picked, onClick: () => { onPick(key === picked ? null : key); } }) as const;
  return (
    <Section id="calendar">
      <CalendarHead />
      <div className="text">
        <div><Read text={text} /></div>
        <p className="small quiet">{t("toss-report.calendar.pick.note")}</p>
        <div className="marks">{levels.map(({ key, label, level }) => <button key={key} {...choice(key)}><LevelMark level={level} />{label}</button>)}</div>
        <CautionNote />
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
