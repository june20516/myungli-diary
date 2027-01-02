import busy from "@examples/new-year-report-busy.json";
import july from "@examples/new-year-report-july.json";
import me from "@examples/new-year-report-me.json";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { t } from "../src/copy/ko.ts";
import { KindRow, MonthDays, Overview, busiestMonths, rareFirst, specialMonths } from "../src/report/overview.tsx";
import { specialItems } from "../src/report/special.tsx";
import type { NewYearReport } from "../src/report/types.ts";
import { cautionsOf, madeOn } from "../src/report/when.ts";

const ME = me.newYear as NewYearReport;
const EXAMPLES = [ME, busy.newYear as NewYearReport, july.newYear as NewYearReport];
const itemsOf = (report: NewYearReport, today = madeOn(report)) => specialItems(report, report.tags ?? [], today);
const rowOf = (report: NewYearReport, key: string, today?: string) => {
  const item = itemsOf(report, today).find(({ when }) => when.key === key);
  if (item === undefined) throw new Error(`견본에 없음: ${key}`);
  return renderToStaticMarkup(<KindRow item={item} isLink />);
};
const dateCount = (html: string) => html.match(/<small>\(/g)?.length ?? 0;

test("처음에는 종류별로 보기: 이름마다 풀이로 가는 링크 하나", () => {
  for (const report of EXAMPLES) {
    const items = itemsOf(report);
    const html = renderToStaticMarkup(<Overview report={report} items={items} today={madeOn(report)} />);
    expect([...html.matchAll(/<a href="#([^"]+)"/g)].map(([, key]) => key).toSorted()).toEqual(items.map(({ when }) => when.key).toSorted());
  }
});

test("하나뿐인 날만 크게, 여섯 번까지는 모두, 일곱 번부터는 가까운 셋과 나머지 수", () => {
  expect(rowOf(ME, "best")).toContain("dates-line");
  const promise = rowOf(ME, "promise");
  expect(promise).not.toContain("dates-line");
  expect(dateCount(promise)).toBe(6);
  const many = rowOf(ME, "tag-samhap");
  expect(dateCount(many)).toBe(3);
  expect(many).toContain(t("toss-report.special.all.count.label", { n: 19 }));
  expect(many).toContain(t("toss-report.special.all.more.cta.dates"));
});

test("지난 날은 빼고 가까운 것부터", () => {
  const html = rowOf(ME, "promise", "2027-06-20");
  expect(html).not.toContain("6월 19일");
  expect(html).toContain("8월 18일");
});

test("드문 것, 많은 것, 한 해 내내의 차례", () => {
  const keys = rareFirst(itemsOf(ME)).map(({ when }) => when.key);
  expect(keys.at(-1)).toBe("tag-gwiin_year");
  expect(keys.indexOf("promise")).toBeLessThan(keys.indexOf("tag-samhap"));
});

test("월별로 보기에는 드는 날이 빠짐없이 있고, 조심할 때에 드는 날만 한 묶음으로 묶임", () => {
  for (const report of EXAMPLES) {
    const items = itemsOf(report);
    const cautions = cautionsOf(report);
    const months = specialMonths(items, madeOn(report));
    const shown = months.flatMap(({ pieces }) => pieces.flatMap(({ ids, start }) => ids.map((id) => `${id} ${start}`)));
    expect(new Set(shown)).toEqual(new Set(items.flatMap(({ when }) => when.stretches.map(({ start }) => `${when.key} ${start}`))));
    for (const month of months) {
      const html = renderToStaticMarkup(<MonthDays month={month} items={items} cautions={cautions} />);
      const touchesCaution = month.pieces.some(({ start, end }) => cautions.some((caution) => start <= caution.end && caution.start <= end));
      expect(html.includes("care-group")).toBe(touchesCaution);
      expect(html.match(/<dt>/g)?.length ?? 0).toBe(month.pieces.length);
    }
  }
});

test("7월에 산 사람의 달은 7월부터", () => {
  const report = july.newYear as NewYearReport;
  expect(specialMonths(itemsOf(report), madeOn(report))[0]?.key).toBe("2027-07");
});

test("몰린 달은 셋까지만 말함", () => {
  const month = (key: string, count: number) => ({ key, month: Number(key.slice(5)), year: null, gone: false, pieces: Array.from({ length: count }, (_, day) => ({ shape: "whole" as const, start: `${key}-0${String(day + 1)}`, end: `${key}-0${String(day + 1)}`, length: 1, days: String(day + 1), weekdays: [], ids: ["best"] })) });
  const months = (...counts: number[]) => busiestMonths(counts.map((count, index) => month(`2027-0${String(index + 2)}`, count))).map(({ key }) => key);
  expect(months(1, 3, 3, 0)).toEqual(["2027-03", "2027-04"]);
  expect(months(2, 2, 2, 2)).toEqual([]);
  expect(months(0, 0)).toEqual([]);
});
