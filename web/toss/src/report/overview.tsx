// 특별한 날을 모아 보는 곳(V179). 할 일로도 달로도 찾고, 조심할 때와 겹치는 날을 그 자리에서 압니다. 화면과 파일이 같은 부품을 씁니다.
import { Fragment, type ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { PropImage, Stickers } from "../stickers/stickers.tsx";
import { Head } from "./band.tsx";
import { StretchDate } from "./board.tsx";
import { MonthSign } from "./cells.tsx";
import { allSameDays, isLong, kindsOf, overlapsOf, ruleOf, shortTitle, stretchesIn, type Overlap } from "./groups.ts";
import { JumpLink } from "./jump.tsx";
import type { SpecialItem } from "./special.tsx";
import { Section, SpokenPause } from "./text.tsx";
import type { NewYearReport, Period } from "./types.ts";
import { exceptText, joinedOf, stretchDays, stretchesLeft } from "./when-words.ts";
import { cautionsLeft, madeOn, type When } from "./when.ts";
import { dayText, groupByMonth, isNextYear, leadAndRest, monthOf, plain, yearOf } from "./words.ts";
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

/** 여러 번 오는 날은 달마다 모아 적습니다. */
function DatesByMonth({ when }: { readonly when: When }) {
  const months = groupByMonth(stretchesLeft(when).map((stretch) => ({ ...stretch, date: stretch.start })));
  const firstNextYear = firstNextYearOf(months.map(({ key }) => key));
  return (
    <dl className="by-month">
      {months.map(({ key, days }) => {
        const first = `${key}-01`;
        return (
          <div key={key} className={key === firstNextYear ? "next-year" : undefined}>
            <dt>{isNextYear(first) && <small>{yearOf(first)}년 </small>}{monthOf(first)}월</dt>
            <dd><DayNumbers stretches={days} /></dd>
          </div>
        );
      })}
    </dl>
  );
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

/** 이름 하나의 소품, 이름, 할 일, 날짜. 첫 문장을 모르는 앞 리포트에는 할 일이 없습니다. 파일과 첫 화면의 견본에는 풀이로 가는 링크가 없습니다. */
export function KindEntry({ item: { when, prop, text }, hasLink = false }: { readonly item: SpecialItem; readonly hasLink?: boolean }) {
  const read = t("toss-report.special.all.more.cta.read");
  const todo = leadAndRest(text)?.lead;
  return (
    <li>
      {prop === undefined ? <span className="prop" /> : <PropImage prop={prop} />}
      <div>
        <div className="name-row">
          <h4 className="name">{when.title}</h4>
          {hasLink && <JumpLink to={when.key} className="go" label={`${when.title} ${read}`}>{read}</JumpLink>}
        </div>
        {todo !== undefined && <p className="todo">{todo}</p>}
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

/** 무엇과 무엇이 겹치고, 그날 무엇을 할지 */
function OverlapRow({ overlap: { items, dates } }: { readonly overlap: Overlap }) {
  return (
    <li>
      <p className="props">{items.map(({ when, prop }) => prop !== undefined && <PropImage key={when.key} prop={prop} />)}</p>
      <div>
        <p className="name">{items.map(({ when }, index) => <Fragment key={when.key}>{index > 0 && ", "}<span>{shortTitle(when.title)}</span></Fragment>)}</p>
        <p className="todo">{allSameDays(items) ? t("toss-report.special.all.overlap.same.label") : dates.map((date, index) => <Fragment key={date}>{index > 0 && ", "}<span>{dayText(date)}</span></Fragment>)}</p>
        <p className="todo">{t(`toss-report.special.all.overlap.rule.note.${ruleOf(items)}`)}</p>
      </div>
    </li>
  );
}

export function Overlaps({ overlaps }: { readonly overlaps: readonly Overlap[] }) {
  return (
    <div className="overlaps">
      <h3 className="big">{t("toss-report.special.all.overlap.title")}</h3>
      <ul className="pairs">{overlaps.map((overlap) => <OverlapRow key={overlap.dates[0]} overlap={overlap} />)}</ul>
    </div>
  );
}

/** 찾는 길. 맨 아래에 있는 조심할 때도 여기서 미리 압니다. */
function Ways({ hasMonths, cautions }: { readonly hasMonths: boolean; readonly cautions: readonly Period[] }) {
  return (
    <nav className="ways" aria-labelledby="days-title">
      <JumpLink to="by-name">{t("toss-report.special.all.way.label.todo")}</JumpLink>
      {hasMonths && <JumpLink to="by-month">{t("toss-report.special.all.way.label.month")}</JumpLink>}
      {cautions.length > 0 && <JumpLink to="care" className="to-care">{t("toss-report.glance.item.label.cautionMany")} <span>{cautions.map(stretchDays).join(", ")}</span></JumpLink>}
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
        {months.length > 0 && <><ByMonthTitle /><YearTable items={items} cautions={cautions} months={months} firstNextYear={firstNextYearOf(months)} /></>}
        {(cautions.length > 0 || overlaps.length > 0) && (
          <div className="day-notes">
            {cautions.length > 0 && <Care report={report} cautions={cautions} />}
            {overlaps.length > 0 && <Overlaps overlaps={overlaps} />}
          </div>
        )}
      </div>
    </Section>
  );
}

/** 풀이의 판 위에 적는 조심할 때의 기간. 그때 할 일은 모아 보는 곳에서 한 번만 말합니다(AQ13-R4). */
export function CareNote({ cautions }: { readonly cautions: readonly Period[] }) {
  return (
    <div className="care-note">
      <p className="name"><MonthSign tone="caution" />{t("toss-report.glance.item.label.cautionMany")} <span>{cautions.map(stretchDays).join(", ")}</span></p>
    </div>
  );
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
