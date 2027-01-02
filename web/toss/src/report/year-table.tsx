// 달로 찾기: 한 줄이 그달의 전부인 한 해의 표(V179). 칸은 여러 번 오는 이름이고, 나머지는 그달의 줄 바로 아래에 한 줄씩 적습니다.
import { Fragment, type ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { PropImage } from "../stickers/stickers.tsx";
import { ShortDate, StretchDate } from "./board.tsx";
import { columnsOf, kindsOf, shortTitle } from "./groups.ts";
import type { SpecialItem } from "./special.tsx";
import type { Period } from "./types.ts";
import { daysInMonth, joinedOf, stretchDays, stretchesLeft, weekendNote, type Dates } from "./when-words.ts";
import { datesIn, dayNumber, isNextYear, monthOf, yearOf } from "./words.ts";

type Items = readonly SpecialItem[];

/** 달 칸의 너비(%) */
const MONTH_WIDTH = 12;

const monthKey = (date: string) => date.slice(0, 7);
const touchesMonth = (month: string, { start, end }: Period) => monthKey(start) <= month && month <= monthKey(end);

/** 첫 일이 있는 달부터 마지막 달까지(2027-02 모양). 사이의 빈 달도 줄이 됩니다(AQ14-R9). 한 해 내내인 이름은 표에 적지 않아 세지 않습니다. */
export function monthsOf(items: Items, cautions: readonly Period[], since: string): readonly string[] {
  const periods = [...items.filter(({ when }) => when.span !== "year").flatMap(({ when }) => stretchesLeft(when)), ...cautions];
  const dates = periods.flatMap(datesIn).filter((date) => monthKey(date) >= monthKey(since)).sort();
  const [start] = dates;
  const end = dates.at(-1);
  return start === undefined || end === undefined ? [] : [...new Set(datesIn({ start, end }).map(monthKey))];
}

/** 이어지는 때가 그달에 걸치는 만큼: 6일부터, 한 달 내내, 7일까지, 3~9일 */
function partText(month: string, { start, end }: Period): string {
  const startsHere = monthKey(start) === month;
  const endsHere = monthKey(end) === month;
  if (startsHere && endsHere) return `${daysInMonth({ start, end })}일`;
  if (startsHere) return t("toss-report.special.all.part.label.from", { d: dayNumber({ date: start }) });
  if (endsHere) return t("toss-report.special.all.part.label.to", { d: dayNumber({ date: end }) });
  return t("toss-report.special.all.part.label.through");
}

/** 하루씩 끊긴 긴 기간은 빠진 날만 따로 말합니다. 그달에 없으면 빈 글입니다. */
export function partsText(month: string, stretches: readonly Dates[]): string {
  const joined = joinedOf(stretches);
  if (joined !== null && touchesMonth(month, joined.period)) {
    const except = joined.except.filter((date) => monthKey(date) === month);
    if (except.length === 0) return partText(month, joined.period);
    const isThrough = monthKey(joined.period.start) < month && month < monthKey(joined.period.end);
    if (isThrough) return t("toss-report.special.all.part.label.except", { dates: except.map((date) => `${String(dayNumber({ date }))}일`).join(", ") });
  }
  return stretches.filter((stretch) => touchesMonth(month, stretch)).map((stretch) => partText(month, stretch)).join(", ");
}

/** 달 이름 곁에 적는 날: 7(일), 10, 20~23(금~월). 낭독기로는 달과 함께 읽습니다. */
export function DayNumbers({ stretches }: { readonly stretches: readonly Dates[] }) {
  return stretches.map((stretch, index) => {
    const comma = index < stretches.length - 1 ? "," : "";
    return (
      <Fragment key={stretch.start}>
        {index > 0 && " "}
        <ShortDate spoken={stretchDays(stretch) + weekendNote(stretch) + comma} className={stretch.length > 1 ? "several" : undefined}>{daysInMonth(stretch)}<small>{weekendNote(stretch)}</small>{comma}</ShortDate>
      </Fragment>
    );
  });
}

/** 날이 모두 같은 이름들의 한 칸. 앞 달에서 이어진 날은 언제까지인지 적습니다. 좁은 화면은 칸 이름(data-name)을 날짜 위에 보이므로 빈칸에는 두지 않습니다. */
function Cell({ column, month }: { readonly column: Items; readonly month: string }) {
  const [first] = column;
  const here = (first === undefined ? [] : stretchesLeft(first.when)).filter((stretch) => touchesMonth(month, stretch));
  const started = here.filter(({ start }) => monthKey(start) === month);
  const carried = here.filter(({ start }) => monthKey(start) < month).map((stretch) => partText(month, stretch));
  return (
    <td data-name={here.length === 0 ? undefined : column.map(({ when }) => shortTitle(when.title)).join(", ")}>
      {here.length === 0 && <span className="spoken">{t("toss-report.special.all.none.label.cell")}</span>}
      {carried.length > 0 && <span>{carried.join(", ")}{started.length > 0 && ", "}</span>}
      <DayNumbers stretches={started} />
    </td>
  );
}

/** 이름의 날도 조심할 때도 없는 달 */
function EmptyMonth({ name, span }: { readonly name: ReactNode; readonly span: number }) {
  return <tr>{name}<td className="no-days" colSpan={span}>{t("toss-report.special.all.none.label.cell")}</td></tr>;
}

function MonthLine({ item: { when, prop }, children }: { readonly item: SpecialItem; readonly children: ReactNode }) {
  return <p className="of-month">{prop !== undefined && <PropImage prop={prop} />}<span>{children} {shortTitle(when.title)}</span></p>;
}

/** 칸이 되지 않는 것: 한 번 오는 날(날짜 차례), 길게 이어지는 때, 조심할 때. 없으면 빈 목록입니다. */
function linesOf(month: string, { once, long }: { readonly once: Items; readonly long: Items }, cautions: readonly Period[]): readonly ReactNode[] {
  const onces = once.flatMap((item) => stretchesLeft(item.when).filter((stretch) => touchesMonth(month, stretch)).map((stretch) => ({ item, stretch })));
  const longs = long.map((item) => ({ item, part: partsText(month, stretchesLeft(item.when)) })).filter(({ item, part }) => item.when.span !== "year" && part !== "");
  const caution = cautions.filter((period) => touchesMonth(month, period)).map((period) => partText(month, period)).join(", ");
  return [
    ...onces.sort((a, b) => a.stretch.start.localeCompare(b.stretch.start)).map(({ item, stretch }) => (
      <MonthLine key={item.when.key} item={item}><b className="marked">{monthKey(stretch.start) === month ? <StretchDate stretch={stretch} /> : partText(month, stretch)}</b></MonthLine>
    )),
    ...longs.map(({ item, part }) => <MonthLine key={item.when.key} item={item}><b>{part}</b></MonthLine>),
    ...(caution === "" ? [] : [<p key="care" className="of-month care"><span><b>{caution}</b> {t("toss-report.glance.item.label.cautionMany")}</span></p>]),
  ];
}

/** 한 달에 날이 많은 이름에 넓은 칸을 줍니다. 이어진 날은 글자가 두 배입니다. */
function weightOf([first]: Items): number {
  const inMonth = new Map<string, number>();
  for (const { start, end } of first === undefined ? [] : stretchesLeft(first.when)) inMonth.set(monthKey(start), (inMonth.get(monthKey(start)) ?? 0) + (start === end ? 1 : 2));
  return 3 + Math.min(4, Math.max(...inMonth.values()));
}

function ColumnWidths({ columns }: { readonly columns: readonly Items[] }) {
  const weights = columns.map(weightOf);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return (
    <colgroup>
      <col style={{ width: `${String(MONTH_WIDTH)}%` }} />
      {weights.length === 0 ? <col /> : weights.map((weight, index) => <col key={index} style={{ width: `${String((100 - MONTH_WIDTH) * weight / total)}%` }} />)}
    </colgroup>
  );
}

function TableHead({ columns }: { readonly columns: readonly Items[] }) {
  return (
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
  );
}

/** months는 그릴 줄입니다. 파일은 달마다 한 덩이로 나눕니다. firstNextYear는 2028년을 앞에 한 번 적을 달입니다. */
export function YearTable({ items, cautions, months, firstNextYear }: { readonly items: Items; readonly cautions: readonly Period[]; readonly months: readonly string[]; readonly firstNextYear: string | undefined }) {
  const kinds = kindsOf(items);
  const columns = columnsOf(kinds.many);
  const span = Math.max(columns.length, 1);
  return (
    <div className="ledger year-table">
      <table>
        <ColumnWidths columns={columns} />
        {columns.length > 0 && <TableHead columns={columns} />}
        <tbody>
          {months.map((month) => {
            const lines = linesOf(month, kinds, cautions);
            const name = <th scope="row">{monthOf(`${month}-01`)}월</th>;
            const hasDays = kinds.many.some(({ when }) => stretchesLeft(when).some((stretch) => touchesMonth(month, stretch)));
            return (
              <Fragment key={month}>
                {month === firstNextYear && <tr className="next-year"><th colSpan={span + 1}>{yearOf(`${month}-01`)}년</th></tr>}
                {!hasDays && lines.length === 0 && <EmptyMonth name={name} span={span} />}
                {columns.length === 0 && lines.length > 0 && <tr>{name}<td>{lines}</td></tr>}
                {columns.length > 0 && (hasDays || lines.length > 0) && <tr>{name}{columns.map((column) => <Cell key={column[0]?.when.key} column={column} month={month} />)}</tr>}
                {columns.length > 0 && lines.length > 0 && <tr className="month-also"><td /><td colSpan={columns.length}>{lines}</td></tr>}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export const firstNextYearOf = (months: readonly string[]) => months.find((month) => isNextYear(`${month}-01`));
