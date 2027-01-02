import me from "@examples/new-year-report-me.json";
import noGoodLeft from "@examples/new-year-report-no-good-left.json";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Overview } from "../src/report/overview.tsx";
import { CautionSpan, ReadingsPart, specialItems } from "../src/report/special.tsx";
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

/** 때가 하나인 가장 좋은 날과 여행이 모두 조심할 달에 드는 리포트 */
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
const lessOf = (report: NewYearReport) => specialItems(report, report.tags ?? [], madeOn(report)).filter(({ when }) => when.stretches.length === 1 && cautionsMet(when.stretches, cautionsOf(report)).length > 0).map((item) => ({
  isNoted: item.note !== undefined,
  hasNote: renderToStaticMarkup(<CautionSpan item={item} cautions={cautionsOf(report)} />) !== "",
}));

test("한마디가 없는 새 리포트: 때가 하나면 하루여도, 며칠 이어져도 조심할 때를 말함", () => {
  const less = lessOf(withoutNotes(IN_CAUTION));
  expect(less).toHaveLength(2);
  for (const shown of less) expect(shown).toEqual({ isNoted: false, hasNote: true });
});

test("조심할 달의 한마디가 있는 앞 리포트: 같은 말을 두 번 하지 않음", () => {
  const less = lessOf(withNotes(withoutNotes(IN_CAUTION)));
  expect(less.filter(({ isNoted }) => isNoted)).toHaveLength(2);
  for (const { isNoted, hasNote } of less) expect(hasNote).toBe(!isNoted);
});

test("1월 1일의 한마디만 있으면 조심할 때는 그대로 말함", () => {
  const report = withoutNotes(IN_CAUTION);
  const { best } = report.specialDays;
  if (best === undefined) throw new Error("견본에 가장 좋은 날이 없음");
  const [first] = lessOf({ ...report, specialDays: { best: { ...best, note: { segments: [{ text: "1월 1일은 쉬는 곳이 많아요." }] } } } });
  expect(first).toEqual({ isNoted: true, hasNote: true });
});

test("여러 번 오는 날의 풀이에는 조심할 때를 적지 않음", () => {
  const items = specialItems(ME, ME.tags ?? [], madeOn(ME)).filter(({ when }) => when.stretches.length > 1);
  expect(items.some(({ when }) => cautionsMet(when.stretches, cautionsOf(ME)).length > 0)).toBe(true);
  for (const item of items) expect(renderToStaticMarkup(<CautionSpan item={item} cautions={cautionsOf(ME)} />)).toBe("");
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
