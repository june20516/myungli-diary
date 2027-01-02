// 특별한 날을 모아 보는 곳(V178). 이름, 할 일, 남은 날짜를 누르지 않고 모두 봅니다. 화면과 파일이 같은 부품을 씁니다.
import { boardOf, touches, type BoardMonth, type Piece } from "@design/web/toss/board/board.js";
import { Fragment, type ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { PropImage, Stickers } from "../stickers/stickers.tsx";
import { Head } from "./band.tsx";
import { PieceText, ShortDate, StretchDate } from "./board.tsx";
import { MonthSign } from "./cells.tsx";
import { allSameDays, groupOf, groupsOf, ledgerColumns, ledgerMonths, overlapsOf, shortItems, shortTitle, stretchesIn, type GroupName, type Overlap } from "./groups.ts";
import { JumpLink } from "./jump.tsx";
import type { SpecialItem } from "./special.tsx";
import { Section, SpokenPause } from "./text.tsx";
import type { NewYearReport, Period } from "./types.ts";
import { cautionsMet, daysInMonth, exceptText, joinedOf, stretchDays, stretchesLeft, weekendNote } from "./when-words.ts";
import { cautionsOf, madeOn, type When } from "./when.ts";
import { dayText, isNextYear, leadAndRest, monthOf, yearOf } from "./words.ts";

type Items = readonly SpecialItem[];

export function OverviewHead({ report }: { readonly report: NewYearReport }) {
  const from = madeOn(report);
  return (
    <Head cut="special" sheep={<Stickers picture={{ kind: "chapter", sheep: "star" }} moving={false} />}>
      <h2 className="big">{t("toss-report.special.section.head")}</h2>
      <p className="small">{from <= report.start ? t("toss-report.special.all.note.year") : t("toss-report.special.all.note.left", { date: dayText(from) })}</p>
    </Head>
  );
}

/** 남은 날을 접지 않고 모두 적습니다(AQ12-R10). */
function DateStickers({ when }: { readonly when: When }) {
  const joined = joinedOf(stretchesLeft(when));
  if (joined !== null) return <><p className="stuck"><span className="date film"><StretchDate stretch={joined.period} /></span></p><p className="todo">{exceptText(joined)}</p></>;
  return (
    <p className="stuck">
      {when.span === "year"
        ? <span className="date film">{t("toss-report.special.tag.count.label.year")}</span>
        : stretchesLeft(when).map((stretch) => <Fragment key={stretch.start}><span className="date film"><StretchDate stretch={stretch} /></span> </Fragment>)}
    </p>
  );
}

/** 이름 하나의 소품, 이름, 할 일. 자주 오는 날의 날짜는 표에 있습니다. 첫 문장을 모르는 앞 리포트에는 할 일이 없습니다. 파일과 첫 화면의 견본에는 풀이로 가는 링크가 없습니다. */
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
        {groupOf(when) !== "often" && <DateStickers when={when} />}
      </div>
    </li>
  );
}

export function GroupTitle({ name }: { readonly name: GroupName }) {
  const title = <h3 className="big">{t(`toss-report.special.all.group.label.${name}`)}</h3>;
  return name === "often" ? <div className="often-head">{title}<p className="todo">{t("toss-report.special.all.often.note")}</p></div> : title;
}

/** 날이 모두 같은 이름들의 한 칸 */
function LedgerCell({ column, month }: { readonly column: Items; readonly month: string }) {
  const [first] = column;
  const days = (first === undefined ? [] : stretchesLeft(first.when)).filter(({ start }) => start.startsWith(month));
  return (
    <td data-name={column.map(({ when }) => shortTitle(when.title)).join(", ")}>
      {days.length === 0
        ? <span className="none">{t("toss-report.special.all.none.label.cell")}</span>
        : days.map((day, index) => {
          const comma = index < days.length - 1 ? "," : "";
          return <Fragment key={day.start}>{index > 0 && " "}<ShortDate spoken={stretchDays(day) + weekendNote(day) + comma}>{daysInMonth(day)}<small>{weekendNote(day)}</small>{comma}</ShortDate></Fragment>;
        })}
    </td>
  );
}

/** 자주 오는 날의 표. 줄은 달, 칸은 이름이라 같은 달의 날짜가 나란히 놓입니다. */
export function Ledger({ items, months }: { readonly items: Items; readonly months: readonly string[] }) {
  const columns = ledgerColumns(items);
  return (
    <div className="ledger">
      <table className="wide">
        <thead className="film">
          <tr>
            <th scope="col">{t("toss-report.special.all.axis.label")}</th>
            {columns.map((column) => (
              <th key={column[0]?.when.key} scope="col">
                <p className="heads">{column.map(({ when, prop }) => prop !== undefined && <PropImage key={when.key} prop={prop} />)}</p>
                <span>{column.map(({ when }, index) => <Fragment key={when.key}>{index > 0 && <>,<br /></>}{shortTitle(when.title)}</Fragment>)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {months.map((month) => (
            <tr key={month}>
              <th scope="row"><MonthAxis month={month} /></th>
              {columns.map((column) => <LedgerCell key={column[0]?.when.key} column={column} month={month} />)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MonthAxis({ month }: { readonly month: string }) {
  const first = `${month}-01`;
  return <>{isNextYear(first) && <small>{yearOf(first)}년 </small>}{monthOf(first)}월</>;
}

/** 무엇과 무엇이 겹치는지를 날짜와 함께 적습니다. */
function OverlapRow({ overlap: { items, dates } }: { readonly overlap: Overlap }) {
  return (
    <li>
      <p className="props">{items.map(({ when, prop }) => prop !== undefined && <PropImage key={when.key} prop={prop} />)}</p>
      <div>
        <p className="name">{items.map(({ when }) => shortTitle(when.title)).join(", ")}</p>
        <p className="todo">{allSameDays(items) ? t("toss-report.special.all.overlap.same.label") : dates.map((date, index) => <Fragment key={date}>{index > 0 && ", "}<span>{dayText(date)}</span></Fragment>)}</p>
      </div>
    </li>
  );
}

/** 조심할 때의 기간. 그때 할 일은 모아 보는 곳에서 한 번만 말합니다(AQ13-R4). */
export function CareNote({ cautions, children }: { readonly cautions: readonly Period[]; readonly children?: ReactNode }) {
  return (
    <div className="care-note">
      <p className="name"><MonthSign tone="caution" />{t("toss-report.glance.item.label.cautionMany")} <span>{cautions.map(stretchDays).join(", ")}</span></p>
      {children}
    </div>
  );
}

/** 겹치는 날과 조심할 때. 규칙은 그것이 쓰이는 자리에서 말하고, 이 리포트에 없는 것은 가리키지 않습니다. 둘 다 없으면 null입니다. */
export function dayNotes(report: NewYearReport, items: Items, today: string): ReactNode {
  const overlaps = overlapsOf(items, today);
  const cautions = cautionsMet(items.flatMap(({ when }) => when.stretches), cautionsOf(report));
  if (overlaps.length === 0 && cautions.length === 0) return null;
  const hasLong = groupsOf(items).long.length > 0;
  return (
    <div className="day-notes">
      {overlaps.length > 0 && (
        <div>
          <h3 className="name">{t("toss-report.special.all.overlap.title")}</h3>
          <p className="todo">{t("toss-report.special.all.overlap.note")}{hasLong && ` ${t("toss-report.special.all.overlap.long.note")}`}</p>
          <ul className="pairs">{overlaps.map((overlap) => <OverlapRow key={overlap.dates[0]} overlap={overlap} />)}</ul>
        </div>
      )}
      {cautions.length > 0 && <CareNote cautions={cautions}><p className="todo">{t("toss-report.special.when.less.note")}{report.glance !== undefined && ` ${t("toss-report.special.when.less.where.note")}`}</p></CareNote>}
    </div>
  );
}

export function Overview({ report, items, today }: { readonly report: NewYearReport; readonly items: Items; readonly today: string }) {
  const groups = groupsOf(items);
  return (
    <Section id="days">
      <OverviewHead report={report} />
      <div className="text">
        {(["rare", "long", "often"] as const).map((name) => groups[name].length > 0 && (
          <Fragment key={name}>
            <GroupTitle name={name} />
            <ul className={name === "often" ? "blocks often" : "blocks"}>{groups[name].map((item) => <KindEntry key={item.when.key} item={item} hasLink />)}</ul>
          </Fragment>
        ))}
        {groups.often.length > 0 && <><Ledger items={groups.often} months={ledgerMonths(groups.often)} /><JumpLink to="months" className="btn line to-months">{t("toss-report.special.all.month.cta")}</JumpLink></>}
        {dayNotes(report, items, today)}
      </div>
    </Section>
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

/** 파일에서 달마다 펼칠 것. 만든 날이 든 달부터이고, 화면의 열두 달처럼 길게 이어지는 때는 없습니다. */
export function specialMonths(items: Items, from: string): readonly BoardMonth[] {
  return boardOf(from, shortItems(items).map(({ when }) => ({ id: when.key, runs: when.stretches }))).filter(({ gone }) => !gone);
}

interface CautionGroup {
  readonly caution: Period | undefined;
  readonly pieces: readonly Piece[];
}
/** 조심할 때에 드는 날은 이어져 있어 한 묶음입니다. */
function cautionGroups(pieces: readonly Piece[], cautions: readonly Period[]): readonly CautionGroup[] {
  return pieces.reduce<readonly CautionGroup[]>((groups, piece) => {
    const caution = cautions.find((period) => touches(piece, [period]));
    const last = groups.at(-1);
    return last !== undefined && last.caution === caution
      ? [...groups.slice(0, -1), { caution, pieces: [...last.pieces, piece] }]
      : [...groups, { caution, pieces: [piece] }];
  }, []);
}

/** 파일의 한 달: 날짜와 이름 모두. 조심할 때가 다음 달로 이어지면 묶음 끝에 언제까지인지 적습니다. */
export function MonthDays({ month: { key, pieces }, items, cautions }: { readonly month: BoardMonth; readonly items: Items; readonly cautions: readonly Period[] }) {
  return cautionGroups(pieces, cautions).map(({ caution, pieces: group }) => {
    const rows = group.map((piece) => ({ key: `${piece.start} ${piece.end}`, date: <PieceText piece={piece} unit="일" />, items: items.filter(({ when }) => piece.ids.includes(when.key)) }));
    const list = <DatedNames key={group[0]?.start} rows={rows} />;
    return caution === undefined ? list : (
      <div key={group[0]?.start} className="care-group">
        <CareNote cautions={[caution]} />
        {list}
        {caution.end.slice(0, 7) > key && <p className="small">{t("toss-report.special.when.less.until.label", { date: dayText(caution.end) })}</p>}
      </div>
    );
  });
}
