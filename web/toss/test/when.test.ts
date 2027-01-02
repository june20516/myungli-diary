import july from "@examples/new-year-report-july.json";
import me from "@examples/new-year-report-me.json";
import { expect, test } from "vitest";
import { REPORTS } from "../preview/reports.ts";
import { knownTags } from "../src/report/tags.ts";
import type { NewYearReport, ReportTag } from "../src/report/types.ts";
import { cautionsMet } from "../src/report/when-words.ts";
import { cautionsOf, whensOf, type When } from "../src/report/when.ts";

const ME = me.newYear as NewYearReport;
const JULY = july.newYear as NewYearReport;
const TITLE = { segments: [{ text: "이름" }] };
const tagOf = (tag: Partial<ReportTag>): ReportTag => ({ kind: "dohwa", family: "attention", title: TITLE, text: TITLE, dates: [], ...tag });
const whens = (report: NewYearReport, today = "2027-02-04") => whensOf(report, knownTags(report.tags), today);
const tagWhen = (tag: Partial<ReportTag>, today = "2027-02-04"): When | undefined => whensOf({ ...ME, specialDays: {} }, [tagOf(tag)], today)[0];

test("본문의 차례대로 모두 같은 모양으로 나옴", () => {
  expect(whens(ME).map(({ key, span }) => [key, span])).toEqual([
    ["best", "days"], ["trip", "periods"], ...(ME.tags ?? []).map(({ kind }) => [`tag-${kind}`, kind === "gwiin_year" ? "year" : "days"]), ["promise", "days"],
  ]);
});

test("하루와 나흘: 양 끝을 모두 센 길이", () => {
  const [best, trip] = whens(ME);
  expect(best?.stretches).toEqual([{ start: "2027-10-24", end: "2027-10-24", length: 1, isPast: false }]);
  expect(trip?.stretches).toMatchObject([{ start: "2027-05-21", end: "2027-05-24", length: 4 }]);
});

test("잇따르는 날은 달과 해가 바뀌어도 한 덩이", () => {
  const when = tagWhen({ allDates: ["2027-02-27", "2027-02-28", "2027-03-01", "2027-03-03", "2027-12-31", "2028-01-01"] });
  expect(when?.stretches.map(({ start, end, length }) => [start, end, length])).toEqual([["2027-02-27", "2027-03-01", 3], ["2027-03-03", "2027-03-03", 1], ["2027-12-31", "2028-01-01", 2]]);
});

test("같은 길이로 이어지는 때는 모두, 앞서 만든 리포트는 첫째 때만 알고 다 모른다고 알림", () => {
  const run = whens(JULY).find(({ key }) => key === "tag-good_days_run");
  const allPeriods = JULY.tags?.find(({ kind }) => kind === "good_days_run")?.allPeriods ?? [];
  expect(allPeriods.length).toBeGreaterThan(1);
  expect(run?.stretches.map(({ start, end }) => ({ start, end }))).toEqual(allPeriods.map(({ start, end }) => ({ start, end })));
  expect(run?.isComplete).toBe(true);
  const period = { start: "2027-08-05", end: "2027-08-08" };
  expect(tagWhen({ period })).toMatchObject({ stretches: [{ ...period, length: 4 }], isComplete: false });
});

test("한 해 내내이면 덩이가 없고, 고른 날만 아는 이름표는 다 모른다고 알림", () => {
  expect(tagWhen({})).toMatchObject({ span: "year", stretches: [], isComplete: true });
  expect(tagWhen({ dates: ["2027-05-03"] })).toMatchObject({ span: "days", isComplete: false });
});

test("오늘이 드는 덩이는 지난 것이 아님", () => {
  const pastOn = (today: string) => tagWhen({ period: { start: "2027-08-05", end: "2027-08-08" } }, today)?.stretches[0]?.isPast;
  expect([pastOn("2027-08-08"), pastOn("2027-08-09")]).toEqual([false, true]);
});

test("조심할 달에 하루라도 드는지", () => {
  const caution = ME.months.find(({ flow }) => flow === "caution");
  if (caution === undefined) throw new Error("견본에 조심할 달이 없음");
  const only = { ...ME, specialDays: {}, months: [caution] };
  const overlap = (start: string, end: string) => cautionsMet(whensOf(only, [tagOf({ period: { start, end } })], "")[0]?.stretches ?? [], cautionsOf(only)).length > 0;
  expect(overlap(caution.start, caution.end)).toBe(true);
  expect(overlap("2027-02-04", caution.start)).toBe(true);
  expect(overlap("2028-01-20", "2028-01-22")).toBe(false);
});

test("잇따르는 조심할 달은 한 덩이", () => {
  const flows = ["caution", "caution", "good", "caution"] as const;
  const months = ME.months.slice(0, 4).map((month, index) => ({ ...month, flow: flows[index] ?? ("neutral" as const) }));
  expect(cautionsOf({ months })).toEqual([{ start: months[0]?.start, end: months[1]?.end }, { start: months[3]?.start, end: months[3]?.end }]);
});

test("어떤 리포트든 이름표의 날 수가 응답의 수와 같음", () => {
  for (const report of Object.values<NewYearReport>(REPORTS)) {
    for (const tag of knownTags(report.tags)) {
      const when = whens(report).find(({ key }) => key === `tag-${tag.kind}`);
      if (tag.allDates !== undefined) expect(when?.stretches.reduce((sum, { length }) => sum + length, 0)).toBe(tag.allDates.length);
    }
  }
});
