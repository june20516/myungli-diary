import busy from "@examples/new-year-report-busy.json";
import july from "@examples/new-year-report-july.json";
import me from "@examples/new-year-report-me.json";
import overlap from "@examples/new-year-report-overlap.json";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { t } from "../src/copy/ko.ts";
import { groupOf, groupsOf, ledgerColumns, ledgerMonths, overlapsOf, shortItems, shortTitle, stretchesIn } from "../src/report/groups.ts";
import { KindEntry, Ledger, MonthDays, Overview, dayNotes, specialMonths } from "../src/report/overview.tsx";
import { specialItems, type SpecialItem } from "../src/report/special.tsx";
import type { NewYearReport } from "../src/report/types.ts";
import { weekendNote } from "../src/report/when-words.ts";
import { cautionsOf, madeOn, type Stretch } from "../src/report/when.ts";
import { lengthOf, plain } from "../src/report/words.ts";

const ME = me.newYear as NewYearReport;
const EXAMPLES = [ME, busy.newYear as NewYearReport, july.newYear as NewYearReport, overlap.newYear as NewYearReport];
const itemsOf = (report: NewYearReport, today = madeOn(report)) => specialItems(report, report.tags ?? [], today);
const overviewOf = (report: NewYearReport, today = madeOn(report)) => renderToStaticMarkup(<Overview report={report} items={itemsOf(report, today)} today={today} />);
const keysOf = (items: readonly SpecialItem[]) => items.map(({ when }) => when.key);

const stretch = (start: string, end = start): Stretch => ({ start, end, length: lengthOf({ start, end }), isPast: false, inCaution: false });
/** 날짜만 바꾼 항목. 날짜는 "시작~끝" 모양입니다. */
function itemOn(key: string, ...dates: readonly string[]): SpecialItem {
  const [item] = itemsOf(ME);
  if (item === undefined) throw new Error("견본에 특별한 날이 없음");
  const stretches = dates.map((date) => { const [start = "", end] = date.split("~"); return stretch(start, end); });
  return { ...item, when: { ...item.when, key, title: `${key}하기 좋은 날`, stretches } };
}
const times = (n: number) => Array.from({ length: n }, (_, index) => `2027-03-${String(index * 2 + 1).padStart(2, "0")}`);

test("이름과 첫 문장이 모두 있고, 누를 단추가 없음", () => {
  for (const report of EXAMPLES) {
    const html = overviewOf(report);
    for (const { when, text } of itemsOf(report)) {
      expect(html).toContain(`<h4 class="name">${when.title}</h4>`);
      if (text.leadCount !== undefined) expect(html).toContain(`<p class="todo">${plain({ segments: text.segments.slice(0, text.leadCount) })}</p>`);
    }
    expect(html).not.toContain("<button");
    expect([...html.matchAll(/<a href="#([^"]+)" class="go"/g)].map(([, key]) => key).sort()).toEqual(keysOf(itemsOf(report)).sort());
  }
});

test("묶음: 여섯 번까지 드물게, 일곱 번부터 자주, 한 번이라도 이레를 넘으면 길게", () => {
  const nameOf = (...dates: readonly string[]) => groupOf(itemOn("산책", ...dates).when);
  expect(nameOf(...times(6))).toBe("rare");
  expect(nameOf(...times(7))).toBe("often");
  expect(nameOf("2027-03-01~2027-03-07")).toBe("rare");
  expect(nameOf("2027-03-01~2027-03-08")).toBe("long");
  expect(nameOf(...times(7), "2027-05-01~2027-05-08")).toBe("long");
  expect(keysOf(groupsOf(itemsOf(ME)).long).at(-1)).toBe("tag-gwiin_year");
});

test("첫 문장을 모르는 앞 리포트는 할 일 없이 이름과 날짜만", () => {
  const html = renderToStaticMarkup(<KindEntry item={{ ...itemOn("산책", "2027-03-01"), text: { segments: [{ text: "긴 풀이" }] } }} />);
  expect(html).not.toContain("todo");
  expect(html).toContain("3월 1일");
});

test("하루씩 끊긴 긴 기간은 한 기간과 빠진 날로", () => {
  const html = renderToStaticMarkup(<KindEntry item={itemOn("산책", "2027-03-05~2027-05-02", "2027-05-04~2027-10-29")} />);
  expect(html.match(/class="date film"/g)).toHaveLength(1);
  expect(html.replaceAll(/<[^>]+>/g, "")).toContain("3월 5일~10월 29일");
  expect(html).toContain(t("toss-report.special.all.except.label", { dates: "5월 3일" }));
});

test("자주 오는 날의 표: 남은 날이 모두 있고, 달을 넘는 날은 시작한 달에, 요일은 주말에만", () => {
  const items = [itemOn("산책", "2027-04-30~2027-05-01", "2027-05-08", "2027-05-10"), itemOn("모임", "2028-01-03")];
  const months = ledgerMonths(items);
  expect(months).toEqual(["2027-04", "2027-05", "2028-01"]);
  const html = renderToStaticMarkup(<Ledger items={items} months={months} />);
  const spoken = [...html.matchAll(/<span class="spoken">([^<]*)<\/span>/g)].map(([, text]) => text);
  expect(spoken).toEqual(["4월 30일~5월 1일(금, 토) ", "5월 8일(토), ", "5월 10일 ", "2028년 1월 3일 "]);
  const shown = html.replaceAll(/<span class="spoken">[^<]*<\/span>/g, "");
  const cells = [...shown.matchAll(/<td data-name="([^"]+)">(.*?)<\/td>/g)].map(([, name, cell = ""]) => `${name ?? ""}: ${cell.replaceAll(/<[^>]+>/g, "")}`);
  const none = t("toss-report.special.all.none.label.cell");
  expect(cells).toEqual(["산책하기: 30~5월 1(금, 토)", `모임하기: ${none}`, "산책하기: 8(토), 10", `모임하기: ${none}`, `산책하기: ${none}`, "모임하기: 3"]);
  expect(html).toContain("<small>2028년 </small>1월");
});

test("겹치는 날: 하루씩 세고, 긴 때와 지난 날은 세지 않음", () => {
  const items = [itemOn("산책", "2027-03-01~2027-03-03", "2027-06-01"), itemOn("모임", "2027-03-02~2027-03-04", "2027-06-01"), itemOn("긴때", "2027-02-10~2027-12-10")];
  const found = (today: string) => overlapsOf(items, today).map(({ items: names, dates }) => [keysOf(names), dates]);
  expect(found("2027-02-04")).toEqual([[["산책", "모임"], ["2027-03-02", "2027-03-03", "2027-06-01"]]]);
  expect(found("2027-03-03")).toEqual([[["산책", "모임"], ["2027-03-03", "2027-06-01"]]]);
  expect(found("2027-06-02")).toEqual([]);
});

test("날이 모두 같은 이름은 표의 한 칸이고, 겹치는 날에는 날짜 대신 한마디", () => {
  const items = [itemOn("산책", ...times(7)), itemOn("모임", ...times(7)), itemOn("공부", ...times(8))];
  expect(ledgerColumns(items).map(keysOf)).toEqual([["산책", "모임"], ["공부"]]);
  const html = renderToStaticMarkup(<Ledger items={items} months={["2027-03"]} />);
  expect(html.match(/<td/g)).toHaveLength(2);
  expect(html).toContain('data-name="산책하기, 모임하기"');
  const notes = (...some: readonly SpecialItem[]) => renderToStaticMarkup(<>{dayNotes(ME, some, "2027-02-04")}</>);
  const same = t("toss-report.special.all.overlap.same.label");
  expect(notes(...items.slice(0, 2))).toContain(same);
  expect(notes(...items.slice(1))).not.toContain(same);
});

test("고른 달의 목록: 그달에 걸치는 날만, 날짜가 같으면 한 줄, 긴 때는 없음", () => {
  const items = [itemOn("산책", "2027-03-05~2027-03-07", "2027-04-20"), itemOn("모임", "2027-03-05~2027-03-07", "2027-03-20"), itemOn("긴때", "2027-02-10~2027-12-10")];
  const rows = stretchesIn(items, { start: "2027-03-06", end: "2027-04-04" }).map(({ stretch: { start }, items: names }) => [start, keysOf(names)]);
  expect(rows).toEqual([["2027-03-05", ["산책", "모임"]], ["2027-03-20", ["모임"]]]);
});

test("좁은 칸의 이름: '좋은 날'을 뺌", () => {
  expect(shortTitle("여럿이 모이기 좋은 날")).toBe("여럿이 모이기");
  expect(shortTitle("새로 시작하기 좋은 며칠")).toBe("새로 시작하기");
  expect(shortTitle("약속의 날")).toBe("약속의 날");
});

test("지난 날은 빼고 가까운 것부터", () => {
  const item = itemsOf(ME, "2027-06-20").find(({ when }) => when.key === "promise");
  if (item === undefined) throw new Error("견본에 약속의 날이 없음");
  const html = renderToStaticMarkup(<KindEntry item={item} />);
  expect(html).not.toContain("6월 19일");
  expect(html).toContain("8월 18일");
});

test("파일의 달마다 본 목록에는 긴 때를 뺀 날이 빠짐없이 있고, 조심할 때에 드는 날만 한 묶음으로 묶임", () => {
  for (const report of EXAMPLES) {
    const items = itemsOf(report);
    const cautions = cautionsOf(report);
    const months = specialMonths(items, madeOn(report));
    const shown = months.flatMap(({ pieces }) => pieces.flatMap(({ ids, start }) => ids.map((id) => `${id} ${start}`)));
    expect(new Set(shown)).toEqual(new Set(shortItems(items).flatMap(({ when }) => when.stretches.map(({ start }) => `${when.key} ${start}`))));
    for (const month of months) {
      const html = renderToStaticMarkup(<MonthDays month={month} items={items} cautions={cautions} />);
      const touchesCaution = month.pieces.some(({ start, end }) => cautions.some((caution) => start <= caution.end && caution.start <= end));
      expect(html.includes("care-group")).toBe(touchesCaution);
      expect(html.match(/<dt>/g)?.length ?? 0).toBe(month.pieces.length);
    }
  }
});

test("7월에 산 사람의 달은 7월부터, 2028년 2월의 날에도 칸이 있음", () => {
  const report = july.newYear as NewYearReport;
  expect(specialMonths(itemsOf(report), madeOn(report))[0]?.key).toBe("2027-07");
  expect(specialMonths([itemOn("산책", "2028-02-04")], madeOn(ME)).at(-1)?.pieces.map(({ start }) => start)).toEqual(["2028-02-04"]);
});

test("조심할 때가 다음 달로 이어지면 묶음 끝에 언제까지인지 적음", () => {
  const [april, may] = ["2027-04", "2027-05"].map((key) => {
    const month = specialMonths(itemsOf(ME), madeOn(ME)).find((one) => one.key === key);
    if (month === undefined) throw new Error(`견본에 없음: ${key}`);
    return renderToStaticMarkup(<MonthDays month={month} items={itemsOf(ME)} cautions={cautionsOf(ME)} />);
  });
  const until = t("toss-report.special.when.less.until.label", { date: "5월 5일" });
  expect(april).toContain(until);
  expect(may).not.toContain(until);
});

test("표의 요일은 토요일이나 일요일이 하루라도 든 때에만, 이틀이면 둘 다, 사흘부터는 양 끝", () => {
  expect(weekendNote(stretch("2027-06-03", "2027-06-04"))).toBe("");
  expect(weekendNote(stretch("2027-06-05"))).toBe("(토)");
  expect(weekendNote(stretch("2027-06-04", "2027-06-05"))).toBe("(금, 토)");
  expect(weekendNote(stretch("2027-06-04", "2027-06-07"))).toBe("(금~월)");
});

test("안내는 이 리포트에 있는 것만 가리킴", () => {
  const long = t("toss-report.special.all.overlap.long.note");
  const where = t("toss-report.special.when.less.where.note");
  const overlapped = [itemOn("산책", "2027-06-10"), itemOn("요리", "2027-06-10")];
  const notesOf = (report: NewYearReport, items: readonly SpecialItem[]) => renderToStaticMarkup(<>{dayNotes(report, items, "2027-02-04")}</>).replaceAll("&#x27;", "'");
  expect(notesOf(ME, overlapped)).not.toContain(long);
  expect(notesOf(ME, [...overlapped, itemOn("정리", "2027-03-01~2027-04-20")])).toContain(long);

  const withoutGlance = { ...ME };
  Reflect.deleteProperty(withoutGlance, "glance");
  const inCaution = cautionsOf(ME).map(({ start }) => itemOn("산책", start));
  expect(notesOf(ME, inCaution)).toContain(where);
  const old = notesOf(withoutGlance, inCaution);
  expect(old).toContain(t("toss-report.special.when.less.note"));
  expect(old).not.toContain(where);
});
