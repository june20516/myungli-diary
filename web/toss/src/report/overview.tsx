// 특별한 날을 모아 보는 곳(V179). 할 일로도 달로도 찾고, 조심할 때와 겹치는 날을 그 자리에서 압니다. 화면과 파일이 같은 부품을 씁니다.
import { Fragment, type ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { PropImage, Stickers } from "../stickers/stickers.tsx";
import { Head } from "./band.tsx";
import { StretchDate } from "./board.tsx";
import { allSameDays, isLong, kindsOf, overlapGroups, overlapsOf, shortTitle, stretchesIn, type ChoiceOverlaps, type Overlap } from "./groups.ts";
import { JumpLink } from "./jump.tsx";
import type { SpecialItem } from "./special.tsx";
import { Section, SpokenPause } from "./text.tsx";
import type { NewYearReport, Period } from "./types.ts";
import { exceptText, joinedOf, stretchDays, stretchesLeft } from "./when-words.ts";
import { cautionsLeft, madeOn, type When } from "./when.ts";
import { dayText, groupByMonth, leadAndRest, monthTitle, plain } from "./words.ts";
import { DayNumbers, YearTable, firstNextYearOf, monthsOf } from "./year-table.tsx";

type Items = readonly SpecialItem[];

export function OverviewHead({ report }: { readonly report: NewYearReport }) {
  const from = madeOn(report);
  return (
    <Head cut="special" sheep={<Stickers picture={{ kind: "chapter", sheep: "star" }} moving={false} />}>
      <h2 className="big" id="days-title">{t("toss-report.special.section.head")}</h2>
      <p className="small">{from <= report.start ? t("toss-report.special.all.note.year") : t("toss-report.special.all.note.left", { date: dayText(from) })}</p>
    </Head>
  );
}

/** 날짜 하나. 누를 것으로 보이지 않게 글자에 형광펜만 긋습니다. */
function Marked({ children }: { readonly children: ReactNode }) {
  return <p className="date-marks"><span className="marked">{children}</span></p>;
}

/** 여러 번 오는 날은 달을 이어 적습니다. 줄이 바뀌어도 알도록 2028년의 달에는 달마다 해를 붙입니다. */
function DatesByMonth({ when }: { readonly when: When }) {
  const months = groupByMonth(stretchesLeft(when).map((stretch) => ({ ...stretch, date: stretch.start })));
  return <dl className="month-flow">{months.map(({ key, days }) => <div key={key}><dt>{monthTitle(key)}</dt><dd><DayNumbers stretches={days} /></dd></div>)}</dl>;
}

/** 남은 날을 접지 않고 모두 적습니다(AQ12-R10). 꼴은 날의 수를 따릅니다. */
function KindDates({ when }: { readonly when: When }) {
  const left = stretchesLeft(when);
  if (when.span === "year") return <Marked>{t("toss-report.special.tag.count.label.year")}</Marked>;
  const joined = joinedOf(left);
  if (joined !== null) return <><Marked><StretchDate stretch={joined.period} /></Marked><p className="todo">{exceptText(joined)}</p></>;
  return isLong(when) || left.length === 1
    ? left.map((stretch) => <Marked key={stretch.start}><StretchDate stretch={stretch} /></Marked>)
    : <DatesByMonth when={when} />;
}

/** 풀이에서 날짜를 보러 돌아올 자리 */
export const entryId = (key: string) => `dates-${key}`;

/** 이름 하나의 소품, 이름, 할 일, 날짜. 첫 문장을 모르는 앞 리포트에는 할 일이 없습니다. 파일과 첫 화면의 견본에는 풀이로 가는 링크가 없습니다. */
export function KindEntry({ item: { when, prop, text }, hasLink = false }: { readonly item: SpecialItem; readonly hasLink?: boolean }) {
  const read = t("toss-report.special.all.more.cta.read");
  const todo = leadAndRest(text)?.lead;
  return (
    <li {...(hasLink && { id: entryId(when.key), tabIndex: -1 })}>
      {prop === undefined ? <span className="prop" /> : <PropImage prop={prop} />}
      <div>
        <h4 className="name">{when.title}</h4>
        {(todo !== undefined || hasLink) && <p className="todo">{todo} {hasLink && <JumpLink to={when.key} className="go" label={`${when.title} ${read}`}>{read}</JumpLink>}</p>}
        <KindDates when={when} />
      </div>
    </li>
  );
}

/** 할 일로 찾기의 차례: 한 번 오는 날, 여러 번 오는 날, 길게 이어지는 때 */
export function inNameOrder(items: Items): Items {
  const { once, many, long } = kindsOf(items);
  return [...once, ...many, ...long];
}

export function ByNameTitle({ items }: { readonly items: Items }) {
  return (
    <>
      <h3 className="big" id="by-name">{t("toss-report.special.all.way.label.todo")}</h3>
      {kindsOf(items).many.length > 0 && <p className="todo">{t("toss-report.special.all.weekday.note")}</p>}
    </>
  );
}

export function ByMonthTitle() {
  return <h3 className="big" id="by-month">{t("toss-report.special.all.way.label.month")}</h3>;
}

/** 무엇을 조심할지는 한눈에의 글 그대로입니다. 한눈에가 없는 앞 리포트에는 기간만 있습니다. */
function careTexts({ glance }: NewYearReport, { start, end }: Period): readonly string[] {
  if (glance === undefined) return [];
  const { caution } = glance;
  return [caution, ...(caution.similar?.months ?? [])]
    .filter((one) => one.start !== undefined && start <= one.start && one.start <= end)
    .map(({ text }) => plain(text));
}

export function Care({ report, cautions }: { readonly report: NewYearReport; readonly cautions: readonly Period[] }) {
  return (
    <div id="care">
      <h3 className="big">{t("toss-report.glance.item.label.cautionMany")}</h3>
      {cautions.map((caution) => (
        <div key={caution.start} className="care-plain">
          <p className="care-dates">{stretchDays(caution)}</p>
          {careTexts(report, caution).map((text) => <p key={text} className="todo">{text}</p>)}
        </div>
      ))}
      <p className="todo">{t("toss-report.special.when.less.note")}</p>
    </div>
  );
}

/** 겹치는 날이 이만큼이면 날짜 대신 횟수. 날짜는 목록과 표에 있습니다. */
const TOO_MANY_DATES = 8;

function OverlapDates({ overlap: { items, dates } }: { readonly overlap: Overlap }) {
  if (allSameDays(items)) return t("toss-report.special.all.overlap.same.label");
  if (dates.length >= TOO_MANY_DATES) return t("toss-report.special.tag.count.label.times", { n: dates.length });
  return dates.map((date, index) => <Fragment key={date}>{index > 0 && ", "}<span>{dayText(date)}</span></Fragment>);
}

/** 무엇과 무엇이 언제 겹치는지 */
function OverlapRow({ overlap }: { readonly overlap: Overlap }) {
  const { items } = overlap;
  return (
    <li>
      <p className="props">{items.map(({ when, prop }) => prop !== undefined && <PropImage key={when.key} prop={prop} />)}</p>
      <div>
        <p className="name">{items.map(({ when }, index) => <Fragment key={when.key}>{index > 0 && ", "}<span>{shortTitle(when.title)}</span></Fragment>)}</p>
        <p className="todo"><OverlapDates overlap={overlap} /></p>
      </div>
    </li>
  );
}

/** 그날 무엇을 할지 한 번 말하고, 이를 따르는 짝을 아래에 모읍니다. */
function OverlapRule({ note, overlaps }: { readonly note: string; readonly overlaps: readonly Overlap[] }) {
  return (
    <div className="overlap-rule">
      <p className="todo">{note}</p>
      <ul className="pairs">{overlaps.map((overlap) => <OverlapRow key={overlap.dates[0]} overlap={overlap} />)}</ul>
    </div>
  );
}

const choiceNote = ({ first }: ChoiceOverlaps) => (first === null
  ? t("toss-report.special.all.overlap.rule.note.tie")
  : t("toss-report.special.all.overlap.rule.note.first", { name: shortTitle(first.when.title) }));

export function Overlaps({ overlaps, today }: { readonly overlaps: readonly Overlap[]; readonly today: string }) {
  const { ruled, choices } = overlapGroups(overlaps, today);
  return (
    <div className="overlaps">
      <h3 className="big">{t("toss-report.special.all.overlap.title")}</h3>
      {ruled.map(({ rule, overlaps: some }) => <OverlapRule key={rule} note={t(`toss-report.special.all.overlap.rule.note.${rule}`)} overlaps={some} />)}
      {choices.map((choice, index) => (
        <OverlapRule key={choice.first?.when.key ?? "tie"} note={`${index === 0 ? `${t("toss-report.special.all.overlap.rule.note.often")} ` : ""}${choiceNote(choice)}`} overlaps={choice.overlaps} />
      ))}
    </div>
  );
}

/** 찾는 길. 조심할 때의 기간도 여기서 미리 압니다. */
function Ways({ hasMonths, cautions }: { readonly hasMonths: boolean; readonly cautions: readonly Period[] }) {
  return (
    <nav className="jumps" aria-labelledby="days-title">
      <p>
        <JumpLink to="by-name">{t("toss-report.special.all.way.label.todo")}</JumpLink>
        {hasMonths && <JumpLink to="by-month">{t("toss-report.special.all.way.label.month")}</JumpLink>}
      </p>
      {cautions.length > 0 && <p className="of-month care"><JumpLink to="care">{t("toss-report.glance.item.label.cautionMany")} {cautions.map(stretchDays).join(", ")}</JumpLink></p>}
    </nav>
  );
}

export function Overview({ report, items, today }: { readonly report: NewYearReport; readonly items: Items; readonly today: string }) {
  const cautions = cautionsLeft(report, today);
  const overlaps = overlapsOf(items, today);
  const months = monthsOf(items, cautions, today);
  return (
    <Section id="days">
      <OverviewHead report={report} />
      <div className="text">
        <Ways hasMonths={months.length > 0} cautions={cautions} />
        <ByNameTitle items={items} />
        <ul className="blocks">{inNameOrder(items).map((item) => <KindEntry key={item.when.key} item={item} hasLink />)}</ul>
        {(cautions.length > 0 || overlaps.length > 0) && (
          <div className="day-notes">
            {cautions.length > 0 && <Care report={report} cautions={cautions} />}
            {overlaps.length > 0 && <Overlaps overlaps={overlaps} today={today} />}
          </div>
        )}
        {months.length > 0 && <><ByMonthTitle /><YearTable items={items} cautions={cautions} months={months} firstNextYear={firstNextYearOf(months)} /></>}
      </div>
    </Section>
  );
}

/** 풀이에 적는 조심할 때의 기간. 그때 할 일은 모아 보는 곳에서 한 번만 말합니다(AQ13-R4). */
export function CareNote({ cautions }: { readonly cautions: readonly Period[] }) {
  return <div className="care-note"><p className="of-month care"><span>{t("toss-report.glance.item.label.cautionMany")} {cautions.map(stretchDays).join(", ")}</span></p></div>;
}

interface DatedRow {
  readonly key: string;
  readonly date: ReactNode;
  readonly items: Items;
}
/** 날짜마다 그날의 이름 */
function DatedNames({ rows }: { readonly rows: readonly DatedRow[] }) {
  return (
    <dl>
      {rows.map(({ key, date, items }) => (
        <div key={key}>
          <dt>{date}</dt>
          <dd>{items.map(({ when, prop }, index) => <span key={when.key}>{index > 0 && <SpokenPause />}{prop !== undefined && <PropImage prop={prop} />}{when.title}</span>)}</dd>
        </div>
      ))}
    </dl>
  );
}

/** 열두 달에서 고른 달의 달력 아래에 놓는 목록. 달력의 소품이 무엇인지도 여기서 압니다. */
export function DaysOfMonth({ items, period }: { readonly items: Items; readonly period: Period }) {
  const rows = stretchesIn(items, period).map(({ stretch, items: here }) => ({ key: `${stretch.start} ${stretch.end}`, date: <StretchDate stretch={stretch} />, items: here }));
  return rows.length > 0 && <div className="month-list"><h4 className="name">{t("toss-report.month.days.title")}</h4><DatedNames rows={rows} /></div>;
}
