import busy from "@examples/new-year-report-busy.json";
import july from "@examples/new-year-report-july.json";
import me from "@examples/new-year-report-me.json";
import noGoodLeft from "@examples/new-year-report-no-good-left.json";
import overlap from "@examples/new-year-report-overlap.json";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { SpokenDates, WhenBoard, boardRows, hasBoard, whenMonths } from "../src/report/board.tsx";
import { Overview } from "../src/report/overview.tsx";
import { CautionFirst, ReadingsPart, specialItems } from "../src/report/special.tsx";
import type { NewYearReport, ReportTag } from "../src/report/types.ts";
import { blocksOf } from "../src/save/blocks.tsx";
import { cautionsMet, joinedOf, nextText, stretchText, whenText } from "../src/report/when-words.ts";
import { t } from "../src/copy/ko.ts";
import { cautionsOf, madeOn, whensOf, type When } from "../src/report/when.ts";

const ME = me.newYear as NewYearReport;
const TEXT = { segments: [{ text: "글" }] };
const whenOf = (tag: Partial<ReportTag>, today = "2027-02-04"): When => {
  const [when] = whensOf({ ...ME, specialDays: {} }, [{ kind: "dohwa", family: "attention", title: TEXT, text: TEXT, dates: [], ...tag }], today);
  if (when === undefined) throw new Error("이름표가 나오지 않음");
  return when;
};
const period = (start: string, end: string) => ({ start, end });
const draw = (when: When, from = "2027-02-04") => renderToStaticMarkup(<WhenBoard when={when} months={whenMonths(when, from)} />);
const marks = (html: string) => html.match(/class="date [^"]*"/g)?.length ?? 0;

test.each([["나", me], ["7월", july], ["날이 가장 많음", busy], ["가장 겹침", overlap]])("드는 날을 몇이든 모두 그리고 읽음: %s", (_, example) => {
  const report = example.newYear as NewYearReport;
  for (const { when } of specialItems(report, report.tags ?? [], madeOn(report))) {
    if (when.span === "year") continue;
    const pieces = whenMonths(when, madeOn(report)).flatMap(({ pieces }) => pieces);
    expect(new Set(pieces.map(({ start }) => start))).toEqual(new Set(when.stretches.map(({ start }) => start)));
    expect(marks(draw(when, madeOn(report)))).toBe(pieces.length);
    expect(renderToStaticMarkup(<SpokenDates when={when} />).match(/<li>/g)).toHaveLength(when.stretches.length);
  }
});

test("이름 아래의 글: 하루, 며칠, 이레가 넘는 기간, 몇 달, 한 해 내내", () => {
  expect(whenText(whenOf({ allDates: ["2027-10-24"] }))).toBe("10월 24일(일)");
  expect(whenText(whenOf({ allPeriods: [period("2027-09-16", "2027-09-19")] }))).toBe("9월 16~19일(목~일)");
  expect(whenText(whenOf({ allPeriods: [period("2027-03-03", "2027-04-05")] }))).toMatch(/^3월 3일~4월 5일, .*34/);
  expect(whenText(whenOf({ count: { value: 5, unit: "month" }, allPeriods: [period("2027-06-06", "2027-11-07")] }))).toMatch(/^6월 6일~11월 7일, .*5/);
  expect(whenText(whenOf({ allPeriods: [period("2027-12-30", "2028-01-02")] }))).toBe("12월 30일~2028년 1월 2일(목~일)");
});

test("고른 날만 아는 앞 리포트는 날 수를 말하지 않음", () => {
  const dates = ["2027-03-01", "2027-05-03"];
  expect(whenText(whenOf({ dates }))).toBeNull();
  expect(whenText(whenOf({ allDates: dates }))).toContain("2");
});

test("가장 가까운 날: 지난 날은 건너뛰고, 모두 지나면 없음", () => {
  const allDates = ["2027-03-01", "2027-05-03"];
  const nextOn = (today: string) => nextText(whenOf({ allDates }, today), today);
  expect(nextOn("2027-03-02")).toContain("5월 3일(월)");
  expect(nextOn("2027-03-02")).toContain("62");
  expect(nextOn("2027-05-03")).not.toContain("5월");
  expect(nextOn("2027-05-04")).toBeNull();
});

test("달을 넘는 기간은 칸마다 이어지고, 지난 날은 옅음", () => {
  const html = draw(whenOf({ allPeriods: [period("2027-02-20", "2027-04-03")] }, "2027-05-01"));
  for (const shape of ["from", "through", "to"]) expect(html).toContain(`class="date ${shape} film past"`);
});

test("줄은 늘 세 달이고, 날이 든 첫 줄부터 마지막 줄까지 빈 줄도 그림", () => {
  const rowsOf = (...allDates: readonly string[]) => boardRows(whenMonths(whenOf({ allDates }), "2027-02-04")).map((row) => row.map(({ month }) => month));
  expect(rowsOf("2027-04-10", "2027-10-10", "2028-01-10")).toEqual([[2, 3, 4], [5, 6, 7], [8, 9, 10], [11, 12, 1]]);
  expect(rowsOf("2027-06-10", "2027-12-10")).toEqual([[5, 6, 7], [8, 9, 10], [11, 12, 1]]);
  expect(rowsOf("2027-09-28")).toEqual([[8, 9, 10]]);
});

/** 날이 하나인 가장 좋은 날, 여행, 며칠 이어지는 때가 모두 조심할 달에 드는 리포트 */
const IN_CAUTION = noGoodLeft.newYear as NewYearReport;
/** 조심할 달의 한마디를 내지 않는 새 server의 리포트 */
const withoutNotes = (report: NewYearReport) => JSON.parse(JSON.stringify(report, (key, value: unknown) => (key === "note" ? undefined : value))) as NewYearReport;
/** 앞 server처럼 가장 좋은 날과 여행에만 조심할 달의 한마디를 붙임 */
function withNotes(report: NewYearReport): NewYearReport {
  const { best, trip, ...others } = report.specialDays;
  if (best === undefined || trip === undefined) throw new Error("견본에 가장 좋은 날이나 여행이 없음");
  const note = { segments: [{ text: "조심할 달에 든 날이라, 큰 약속은 하나만 잡아 보세요." }] };
  return { ...report, specialDays: { ...others, best: { ...best, note }, trip: { ...trip, note } } };
}
const lessOf = (report: NewYearReport) => specialItems(report, report.tags ?? [], madeOn(report)).filter(({ when }) => when.stretches.some(({ inCaution }) => inCaution)).map((item) => ({
  isNoted: item.note !== undefined,
  hasNote: renderToStaticMarkup(<CautionFirst item={item} cautions={cautionsOf(report)} />) !== "",
}));

test("한마디가 없는 새 리포트: 날이 하나뿐이어도, 며칠 이어져도 조심할 때를 말함", () => {
  const less = lessOf(withoutNotes(IN_CAUTION));
  expect(less.length).toBeGreaterThanOrEqual(3);
  for (const shown of less) expect(shown).toEqual({ isNoted: false, hasNote: true });
});

test("조심할 달의 한마디가 있는 앞 리포트: 같은 말을 두 번 하지 않음", () => {
  const less = lessOf(withNotes(withoutNotes(IN_CAUTION)));
  expect(less.filter(({ isNoted }) => isNoted)).toHaveLength(2);
  expect(less.length).toBeGreaterThan(2);
  for (const { isNoted, hasNote } of less) expect(hasNote).toBe(!isNoted);
});

test("1월 1일의 한마디만 있으면 조심할 때는 그대로 말함", () => {
  const report = withoutNotes(IN_CAUTION);
  const { best } = report.specialDays;
  if (best === undefined) throw new Error("견본에 가장 좋은 날이 없음");
  const [first] = lessOf({ ...report, specialDays: { best: { ...best, note: { segments: [{ text: "1월 1일은 쉬는 곳이 많아요." }] } } } });
  expect(first).toEqual({ isNoted: true, hasNote: true });
});

test("묶음말은 날이 아니라 번을 셈", () => {
  const allPeriods = [period("2027-03-01", "2027-03-02"), period("2027-05-03", "2027-05-05")];
  expect(whenText(whenOf({ allPeriods }))).toBe(t("toss-report.special.tag.count.label.times", { n: 2 }));
  expect(whenText(whenOf({ allPeriods: allPeriods.slice(0, 1).concat(period("2027-06-07", "2027-06-08")) }))).toBe(t("toss-report.special.tag.count.label.runs", { n: 2, k: 2 }));
});

test("이미 시작한 기간에는 남은 날이 없음", () => {
  const nextOn = (today: string) => nextText(whenOf({ allPeriods: [period("2027-06-06", "2027-11-07")] }, today), today);
  expect(nextOn("2027-06-05")).toBe(t("toss-report.special.when.next.label.start", { n: 1 }));
  expect(nextOn("2027-06-06")).toBe(t("toss-report.special.when.next.label.today"));
  expect(nextOn("2027-06-07")).toBeNull();
});

test("긴 기간을 하나로 적는 것은 하루씩, 세 번까지 끊겼을 때만", () => {
  const joined = (...periods: readonly (readonly [string, string])[]) => joinedOf(whenOf({ allPeriods: periods.map(([start, end]) => period(start, end)) }).stretches);
  expect(joined(["2027-03-05", "2027-05-02"], ["2027-05-04", "2027-07-01"])).toMatchObject({ period: { start: "2027-03-05", end: "2027-07-01" }, except: ["2027-05-03"] });
  expect(joined(["2027-03-05", "2027-05-02"])).toBeNull();
  expect(joined(["2027-03-05", "2027-05-02"], ["2027-05-05", "2027-07-01"])).toBeNull();
  expect(joined(["2027-03-05", "2027-03-06"], ["2027-03-08", "2027-03-09"])).toBeNull();
  const gaps = (n: number) => joined(["2027-03-01", "2027-03-20"], ...Array.from({ length: n }, (_, index) => [`2027-03-${String(22 + index * 2)}`, `2027-03-${String(22 + index * 2)}`] as const));
  expect(gaps(3)?.except).toEqual(["2027-03-21", "2027-03-23", "2027-03-25"]);
  expect(gaps(4)).toBeNull();
  expect(whenText(whenOf({ allPeriods: [period("2027-03-05", "2027-05-02"), period("2027-05-04", "2027-07-01")] }))).toBe("3월 5일~7월 1일");
});

test("때가 하나이고 이레까지면 판이 없음", () => {
  expect(hasBoard(whenOf({ allDates: ["2027-10-24"] }))).toBe(false);
  expect(hasBoard(whenOf({ allPeriods: [period("2027-05-03", "2027-05-09")] }))).toBe(false);
  expect(hasBoard(whenOf({ allPeriods: [period("2027-05-03", "2027-05-10")] }))).toBe(true);
  expect(hasBoard(whenOf({ allDates: ["2027-10-24", "2027-11-24"] }))).toBe(true);
});

test("빈 달에는 없다고 적음", () => {
  const html = draw(whenOf({ allPeriods: [period("2027-02-20", "2027-12-20")] }));
  expect(html.match(/class="none"/g)).toHaveLength(1);
});

test("조심할 때에 할 일은 모아 보는 곳에서 한 번만 말함(화면과 파일)", () => {
  const report = withoutNotes(ME);
  const props = { report, tags: report.tags ?? [], items: specialItems(report, report.tags ?? [], "2027-02-04"), today: "2027-02-04" };
  const screen = renderToStaticMarkup(<><Overview {...props} /><ReadingsPart {...props} /></>);
  const inFile = renderToStaticMarkup(<>{blocksOf(report).map(({ content }, index) => <div key={index}>{content}</div>)}</>);
  for (const html of [screen, inFile]) expect(html.split(t("toss-report.special.when.less.note"))).toHaveLength(2);
});

test("지난 날만 든 조심할 때는 말하지 않음", () => {
  const cautions = [period("2027-03-06", "2027-04-04"), period("2027-08-08", "2027-09-07")];
  const metOn = (today: string) => cautionsMet(whenOf({ allDates: ["2027-03-10", "2027-08-10"] }, today).stretches, cautions);
  expect(metOn("2027-02-04")).toEqual(cautions);
  expect(metOn("2027-05-01")).toEqual(cautions.slice(1));
  expect(metOn("2027-08-11")).toEqual([]);
});

test("요일: 하루는 하나, 이틀은 쉼표, 사흘부터는 물결", () => {
  const textOf = (start: string, end: string, length: number) => stretchText({ start, end, length });
  expect(textOf("2027-10-24", "2027-10-24", 1)).toBe("10월 24일(일)");
  expect(textOf("2027-06-10", "2027-06-11", 2)).toBe("6월 10~11일(목, 금)");
  expect(textOf("2027-05-21", "2027-05-24", 4)).toBe("5월 21~24일(금~월)");
  expect(textOf("2028-01-30", "2028-02-01", 3)).toBe("2028년 1월 30일~2월 1일(일~화)");
});
