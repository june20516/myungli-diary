import busy from "@examples/new-year-report-busy.json";
import july from "@examples/new-year-report-july.json";
import me from "@examples/new-year-report-me.json";
import overlap from "@examples/new-year-report-overlap.json";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { t } from "../src/copy/ko.ts";
import { columnsOf, fewestOf, isLong, kindsOf, overlapGroups, overlapsOf, ruleOf, shortTitle, stretchesIn } from "../src/report/groups.ts";
import { Care, KindEntry, Overlaps, Overview } from "../src/report/overview.tsx";
import { specialItems, type SpecialItem } from "../src/report/special.tsx";
import type { NewYearReport, Period } from "../src/report/types.ts";
import { stretchDays, stretchText, stretchesLeft, weekendNote } from "../src/report/when-words.ts";
import { cautionsLeft, cautionsOf, madeOn, type Stretch } from "../src/report/when.ts";
import { datesIn, lengthOf, plain } from "../src/report/words.ts";
import { YearTable, firstNextYearOf, monthsOf, partsText } from "../src/report/year-table.tsx";

const ME = me.newYear as NewYearReport;
const EXAMPLES = [ME, busy.newYear as NewYearReport, july.newYear as NewYearReport, overlap.newYear as NewYearReport];
const itemsOf = (report: NewYearReport, today = madeOn(report)) => specialItems(report, report.tags ?? [], today);
const overviewOf = (report: NewYearReport, today = madeOn(report)) => renderToStaticMarkup(<Overview report={report} items={itemsOf(report, today)} today={today} />);
const keysOf = (items: readonly SpecialItem[]) => items.map(({ when }) => when.key);

const stretch = (start: string, end = start): Stretch => ({ start, end, length: lengthOf({ start, end }), isPast: false });
/** 날짜만 바꾼 항목. 날짜는 "시작~끝" 모양입니다. */
function itemOn(key: string, ...dates: readonly string[]): SpecialItem {
  const [item] = itemsOf(ME);
  if (item === undefined) throw new Error("견본에 특별한 날이 없음");
  const stretches = dates.map((date) => { const [start = "", end] = date.split("~"); return stretch(start, end); });
  return { ...item, when: { ...item.when, key, title: `${key}하기 좋은 날`, stretches } };
}
const wordsOf = (html: string) => html.replaceAll(/<span class="spoken">[^<]*<\/span>/g, "").replaceAll(/<[^>]+>/g, "").replaceAll("&#x27;", "'");
/** 낭독기가 읽는 날짜. 뒤의 쉼표는 뺍니다. */
const spokenIn = (html: string) => [...html.matchAll(/<span class="spoken">([^<]*?),? <\/span>/g)].map(([, date]) => date);
/** 빈칸은 낭독기에만 "없음"입니다. */
const NONE = t("toss-report.special.all.none.label.cell");
/** 표의 줄마다 보이는 글. 빈칸은 "없음"으로 적습니다. */
function rowsOf(items: readonly SpecialItem[], cautions: readonly Period[] = [], since = "2027-02-04"): readonly string[] {
  const months = monthsOf(items, cautions, since);
  const html = renderToStaticMarkup(<YearTable items={items} cautions={cautions} months={months} firstNextYear={firstNextYearOf(months)} />);
  const visible = html.replaceAll(/<span class="spoken">([^<]*)<\/span>(?=<\/td>)/g, (spoken, text) => (text === NONE ? NONE : spoken));
  return [...(/<tbody>(.*)<\/tbody>/.exec(visible)?.[1] ?? "").matchAll(/<tr[^>]*>(.*?)<\/tr>/g)].map(([, row = ""]) => [...row.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)].map(([, cell = ""]) => wordsOf(cell)).filter((text) => text !== "").join(" | "));
}
const times = (n: number) => Array.from({ length: n }, (_, index) => `2027-03-${String(index * 2 + 1).padStart(2, "0")}`);

test("이름과 첫 문장이 모두 있고, 누를 단추가 없음", () => {
  for (const report of EXAMPLES) {
    const html = overviewOf(report);
    for (const { when, text } of itemsOf(report)) {
      expect(html).toContain(`<h4 class="name">${when.title}</h4>`);
      if (text.leadCount !== undefined) expect(html).toContain(`<p class="todo">${plain({ segments: text.segments.slice(0, text.leadCount) })}`);
    }
    expect(html).not.toContain("<button");
    expect([...html.matchAll(/<a href="#([^"]+)" class="go"/g)].map(([, key]) => key).sort()).toEqual(keysOf(itemsOf(report)).sort());
  }
});

test("차례: 한 번, 여러 번(적은 것부터), 길게 이어지는 때(한 해 내내가 끝)", () => {
  const items = [itemOn("모임", ...times(7)), itemOn("긴때", "2027-03-01~2027-03-08"), itemOn("공부", ...times(2)), itemOn("산책", "2027-03-01~2027-03-07")];
  const { once, many, long } = kindsOf(items);
  expect([once, many, long].map(keysOf)).toEqual([["산책"], ["공부", "모임"], ["긴때"]]);
  expect(isLong(itemOn("산책", ...times(7), "2027-05-01~2027-05-08").when)).toBe(true);
  expect(keysOf(kindsOf(itemsOf(ME)).long).at(-1)).toBe("tag-gwiin_year");
});

test("첫 문장을 모르는 앞 리포트는 할 일 없이 이름과 날짜만", () => {
  const html = renderToStaticMarkup(<KindEntry item={{ ...itemOn("산책", "2027-03-01"), text: { segments: [{ text: "긴 풀이" }] } }} />);
  expect(html).not.toContain("todo");
  expect(html).toContain("3월 1일");
});

test("하루씩 끊긴 긴 기간은 한 기간과 빠진 날로", () => {
  const html = renderToStaticMarkup(<KindEntry item={itemOn("산책", "2027-03-05~2027-05-02", "2027-05-04~2027-10-29")} />);
  expect(html.match(/class="marked"/g)).toHaveLength(1);
  expect(wordsOf(html)).toContain("3월 5일~10월 29일");
  expect(html).toContain(t("toss-report.special.all.except.label", { dates: "5월 3일" }));
});

test("달로 찾기: 칸은 여러 번 오는 이름, 요일은 주말에만, 달을 넘는 날은 다음 달에도 언제까지인지", () => {
  const items = [itemOn("산책", "2027-04-30~2027-05-01", "2027-05-08", "2027-05-10"), itemOn("모임", "2027-04-02", "2028-01-03")];
  const none = t("toss-report.special.all.none.label.cell");
  const until = t("toss-report.special.all.part.label.to", { d: 1 });
  expect(rowsOf(items)).toEqual([`4월 | 2 | 30~5월 1(금, 토)`, `5월 | ${none} | ${until}, 8(토), 10`, ...[6, 7, 8, 9, 10, 11, 12].map((month) => `${String(month)}월 | ${none}`), "2028년", `1월 | 3 | ${none}`]);
});

test("달로 찾기: 사이의 빈 달은 흐린 없음 한 번, 첫 달의 앞과 마지막 달의 뒤는 그리지 않음", () => {
  const none = t("toss-report.special.all.none.label.cell");
  expect(rowsOf([itemOn("산책", "2027-04-02", "2027-06-03"), itemOn("모임", "2027-04-05", "2027-06-07")])).toEqual(["4월 | 2 | 5", `5월 | ${none}`, "6월 | 3 | 7"]);
  expect(rowsOf([itemOn("요리", "2027-04-02"), itemOn("정리", "2027-06-03")])).toEqual(["4월 | 4월 2일(금) 요리하기", `5월 | ${none}`, "6월 | 6월 3일(목) 정리하기"]);
});

test("달로 찾기: 날이 없는 칸에는 좁은 화면에서 보이는 칸 이름이 없음", () => {
  const items = [itemOn("산책", "2027-04-02", "2027-05-03"), itemOn("모임", "2027-04-05", "2027-04-07")];
  const html = renderToStaticMarkup(<YearTable items={items} cautions={[]} months={["2027-04", "2027-05"]} firstNextYear={undefined} />);
  expect([...html.matchAll(/data-name="([^"]*)"/g)].map(([, name]) => name)).toEqual(["산책하기", "모임하기", "산책하기"]);
});

test("달로 찾기: 한 해 내내인 이름은 줄을 늘리지 않음", () => {
  const item = itemOn("만남", "2027-02-04~2028-02-04");
  const wholeYear = { ...item, when: { ...item.when, span: "year" as const } };
  expect(rowsOf([wholeYear, itemOn("산책", "2027-04-02", "2027-05-03")])).toEqual(["4월 | 2", "5월 | 3"]);
  expect(rowsOf([wholeYear])).toEqual([]);
});

test("달로 찾기: 한 번 오는 날, 길게 이어지는 때, 조심할 때는 그달의 줄 아래", () => {
  const items = [itemOn("산책", ...times(2)), itemOn("요리", "2027-04-30~2027-05-02"), itemOn("정리", "2027-03-05~2027-05-02", "2027-05-04~2027-07-10")];
  const cautions = [{ start: "2027-06-06", end: "2027-08-07" }];
  const part = (kind: "from" | "to", d: number) => t(`toss-report.special.all.part.label.${kind}`, { d });
  const through = t("toss-report.special.all.part.label.through");
  const none = t("toss-report.special.all.none.label.cell");
  const care = t("toss-report.glance.item.label.cautionMany");
  expect(rowsOf(items, cautions)).toEqual([
    "3월 | 1, 3", `${part("from", 5)} 정리하기`,
    `4월 | ${none}`, `4월 30일~5월 2일(금~일) 요리하기${through} 정리하기`,
    `5월 | ${none}`, `${part("to", 2)} 요리하기${t("toss-report.special.all.part.label.except", { dates: "3일" })} 정리하기`,
    `6월 | ${none}`, `${through} 정리하기${part("from", 6)} ${care}`,
    `7월 | ${none}`, `${part("to", 10)} 정리하기${through} ${care}`,
    `8월 | ${none}`, `${part("to", 7)} ${care}`,
  ]);
  expect(rowsOf(items.slice(1, 2))).toEqual(["4월 | 4월 30일~5월 2일(금~일) 요리하기", `5월 | ${part("to", 2)} 요리하기`]);
});

test("빠진 날이 기간의 첫 달이나 끝 달에 있으면 이어진 만큼씩 적음", () => {
  const { when: { stretches } } = itemOn("정리", "2027-03-05~2027-03-19", "2027-03-21~2027-05-10");
  const from = (d: number) => t("toss-report.special.all.part.label.from", { d });
  expect(partsText("2027-03", stretches)).toBe(`5~19일, ${from(21)}`);
  expect(partsText("2027-04", stretches)).toBe(t("toss-report.special.all.part.label.through"));
  expect(partsText("2027-06", stretches)).toBe("");
});

test("견본마다 남은 날이 할 일로 찾기와 달로 찾기에 모두 있음", () => {
  for (const report of EXAMPLES) {
    const html = overviewOf(report);
    const halves = html.split('id="by-month"');
    const { once, many } = kindsOf(itemsOf(report));
    for (const half of halves) {
      for (const { when } of once) expect(wordsOf(half)).toContain(stretchText(stretchesLeft(when)[0] ?? stretch("")));
      for (const { when } of many) for (const one of stretchesLeft(when)) expect(spokenIn(half)).toContain(stretchDays(one) + weekendNote(one));
    }
  }
});

test("견본마다 표에 남은 날과 조심할 때의 달이 빠짐없이 이어지고, 지난 달은 없음", () => {
  for (const report of EXAMPLES) {
    for (const today of [madeOn(report), "2027-10-25"]) {
      const cautions = cautionsLeft(report, today);
      const items = itemsOf(report, today);
      const ahead = [...items.filter(({ when }) => when.span !== "year").flatMap(({ when }) => when.stretches), ...cautions].flatMap(datesIn).filter((date) => date >= today);
      const months = monthsOf(items, cautions, today);
      for (const date of ahead) expect(months).toContain(date.slice(0, 7));
      expect(months.every((month) => month >= today.slice(0, 7))).toBe(true);
      const [first = ""] = months;
      expect(months).toEqual([...new Set(datesIn({ start: `${first}-01`, end: `${months.at(-1) ?? ""}-01` }).map((date) => date.slice(0, 7)))]);
    }
  }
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
  expect(columnsOf(items).map(keysOf)).toEqual([["산책", "모임"], ["공부"]]);
  expect(rowsOf(items)).toEqual(["3월 | 1, 3, 5, 7(일), 9, 11, 13(토) | 1, 3, 5, 7(일), 9, 11, 13(토), 15"]);
  const notes = (...some: readonly SpecialItem[]) => renderToStaticMarkup(<Overlaps overlaps={overlapsOf(some, "2027-02-04")} today="2027-02-04" />);
  const same = t("toss-report.special.all.overlap.same.label");
  expect(notes(...items.slice(0, 2))).toContain(same);
  expect(notes(...items.slice(1))).not.toContain(same);
});

test("겹치는 날에 할 일: 위에서부터 먼저 맞는 것", () => {
  const withKind = (kind: "best" | "trip", ...dates: readonly string[]) => { const item = itemOn(kind, ...dates); return { ...item, when: { ...item.when, kind } }; };
  const tagOn = (key: string, ...dates: readonly string[]) => { const item = itemOn(key, ...dates); return { ...item, when: { ...item.when, kind: "tag" as const } }; };
  const best = withKind("best", "2027-03-03");
  const trip = withKind("trip", "2027-03-02~2027-03-05");
  const many = tagOn("산책", ...times(3));
  expect(ruleOf([many, tagOn("모임", ...times(3))])).toBe("together");
  expect(ruleOf([best, trip])).toBe("together");
  expect(ruleOf([best, many])).toBe("best");
  expect(ruleOf([trip, many])).toBe("trip");
  expect(ruleOf([tagOn("요리", "2027-03-03"), many])).toBe("single");
  expect(ruleOf([best, trip, many])).toBe("one");
  expect(ruleOf([many, tagOn("모임", ...times(4))])).toBeNull();
});

test("여러 번 오는 일끼리 겹치면 남은 날수가 가장 적은 이름부터: 나흘씩 두 번은 여드레", () => {
  const chores = itemOn("미룬 일", "2027-03-01~2027-03-04", "2027-04-01~2027-04-04");
  const learn = itemOn("배움", ...times(7));
  expect(fewestOf([chores, learn], "2027-02-04")).toBe(learn);
  expect(fewestOf([chores, itemOn("모임", ...times(8))], "2027-02-04")).toBeNull();
});

test("남은 날수: 이미 시작한 때는 오늘부터만", () => {
  const chores = itemOn("미룬 일", "2027-03-01~2027-03-04", "2027-04-01~2027-04-04");
  const learn = itemOn("배움", ...Array.from({ length: 7 }, (_, index) => `2027-05-${String(index * 2 + 10)}`));
  expect(fewestOf([chores, learn], "2027-03-02")).toBeNull();
  expect(fewestOf([chores, learn], "2027-03-03")).toBe(chores);
});

test("겹치는 날: 안내는 한 번씩, 정한 차례로, 여러 번 오는 일끼리는 먼저 할 이름마다", () => {
  const best = { ...itemOn("으뜸", "2027-03-01"), when: { ...itemOn("으뜸", "2027-03-01").when, kind: "best" as const } };
  const learn = itemOn("배움", "2027-03-03", "2027-03-05");
  const walk = itemOn("산책", "2027-03-01", "2027-03-03", "2027-04-01", "2027-04-03");
  const meet = itemOn("모임", "2027-03-05", "2027-04-01", "2027-04-03", "2027-04-05", "2027-04-07");
  const clean = itemOn("정리", "2027-04-05", "2027-05-01", "2027-05-03", "2027-05-05", "2027-05-07");
  const overlaps = overlapsOf([meet, clean, best, walk, learn], "2027-02-04");
  const { ruled, choices } = overlapGroups(overlaps, "2027-02-04");
  expect(ruled.map(({ rule }) => rule)).toEqual(["best"]);
  expect(choices.map(({ first, overlaps: some }) => [first?.when.key, some.length])).toEqual([["배움", 2], ["산책", 1], [undefined, 1]]);
  const words = wordsOf(renderToStaticMarkup(<Overlaps overlaps={overlaps} today="2027-02-04" />));
  for (const note of ["best", "often", "tie"] as const) expect(words.split(t(`toss-report.special.all.overlap.rule.note.${note}`))).toHaveLength(2);
  expect(words).toContain(t("toss-report.special.all.overlap.rule.note.first", { name: "배움하기" }));
});

test("겹치는 날이 여덟 번부터는 날짜 대신 횟수", () => {
  const dates = Array.from({ length: 9 }, (_, index) => `2027-03-${String(index * 2 + 10)}`);
  const html = (n: number) => wordsOf(renderToStaticMarkup(<Overlaps overlaps={overlapsOf([itemOn("산책", ...dates), itemOn("모임", ...dates.slice(0, n))], "2027-02-04")} today="2027-02-04" />));
  expect(html(7)).toContain("3월 10일, 3월 12일");
  expect(html(8)).toContain(t("toss-report.special.tag.count.label.times", { n: 8 }));
  expect(html(8)).not.toContain("3월 10일");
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

test("표의 요일은 토요일이나 일요일이 하루라도 든 때에만, 이틀이면 둘 다, 사흘부터는 양 끝", () => {
  expect(weekendNote(stretch("2027-06-03", "2027-06-04"))).toBe("");
  expect(weekendNote(stretch("2027-06-05"))).toBe("(토)");
  expect(weekendNote(stretch("2027-06-04", "2027-06-05"))).toBe("(금, 토)");
  expect(weekendNote(stretch("2027-06-04", "2027-06-07"))).toBe("(금~월)");
});

test("조심할 때: 기간마다 무엇을 조심할지 한눈에의 글 그대로, 한눈에가 없는 앞 리포트는 기간만", () => {
  const { glance } = ME;
  if (glance === undefined) throw new Error("견본에 한눈에가 없음");
  const careOf = (report: NewYearReport) => wordsOf(renderToStaticMarkup(<Care report={report} cautions={cautionsOf(report)} />));
  const texts = [glance.caution, ...(glance.caution.similar?.months ?? [])].map(({ text }) => plain(text));
  for (const text of texts) expect(careOf(ME)).toContain(text);
  const withoutGlance = { ...ME };
  Reflect.deleteProperty(withoutGlance, "glance");
  for (const text of texts) expect(careOf(withoutGlance)).not.toContain(text);
  expect(careOf(withoutGlance)).toContain(t("toss-report.special.when.less.note"));
});

test("늦게 산 사람에게 먼저 끝난 조심할 때를 말하지 않고, 조심할 때가 없으면 찾는 길도 둘", () => {
  const today = "2027-12-20";
  const late = { ...ME, calendar: { ...ME.calendar, countsFrom: today } };
  expect(cautionsOf(late).length).toBeGreaterThan(0);
  expect(cautionsLeft(late, today)).toEqual(cautionsOf(late).filter(({ end }) => end >= today));
  const html = overviewOf({ ...late, months: late.months.map((month) => ({ ...month, flow: "neutral" as const })) }, today);
  expect(html).not.toContain('id="care"');
  expect(/<nav class="jumps".*?<\/nav>/.exec(html)?.[0].match(/<a /g)).toHaveLength(2);
});
