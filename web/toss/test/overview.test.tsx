import busy from "@examples/new-year-report-busy.json";
import july from "@examples/new-year-report-july.json";
import me from "@examples/new-year-report-me.json";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { t } from "../src/copy/ko.ts";
import { whenMonths } from "../src/report/board.tsx";
import { KindRow, MonthDays, Overview, rareFirst, specialMonths } from "../src/report/overview.tsx";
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

test("하나뿐인 날만 크게, 여섯 번까지는 모두, 일곱 번부터는 달로 묶어 모두", () => {
  expect(rowOf(ME, "best")).toContain("dates-line");
  const promise = rowOf(ME, "promise");
  expect(promise).not.toContain("dates-line");
  expect(dateCount(promise)).toBe(6);
  const many = rowOf(ME, "tag-samhap");
  expect(dateCount(many)).toBe(0);
  const samhap = itemsOf(ME).find(({ when }) => when.key === "tag-samhap");
  expect(many.match(/<dd>.*?<\/dd>/g)?.join("").match(/<span>/g)).toHaveLength(samhap?.when.stretches.length ?? 0);
  expect(many).not.toContain(t("toss-report.special.all.more.cta.dates"));
});

/** 약속의 날만 바꾼 리포트. R9 뒤에는 2028년 2월 4일까지의 날이 옵니다. */
function promisedOn(dates: readonly string[]): NewYearReport {
  const { promise, ...others } = ME.specialDays;
  if (promise === undefined) throw new Error("견본에 약속의 날이 없음");
  return { ...ME, specialDays: { ...others, promise: { ...promise, dates } } };
}
const writtenText = (html: string) => html.replaceAll(/<dt>/g, "/").replaceAll(/<[^>]+>/g, "");

test("달로 묶은 날짜: 이어진 날, 달을 넘는 날, 2028년", () => {
  const html = rowOf(promisedOn(["2027-02-14", "2027-02-26", "2027-03-10", "2027-03-11", "2027-04-30", "2027-05-01", "2027-08-18", "2028-01-03", "2028-01-31", "2028-02-01", "2028-02-04"]), "promise");
  expect(writtenText(html)).toContain("/2월14, 26일/3월10~11일/4월30~5월 1일/8월18일/2028년1월3, 31~2월 1일/2028년2월4일");
  expect(html).toContain('class="month-dates"');
});

test("한 달에 다섯 번 이상이면 한 줄에 한 달씩", () => {
  expect(rowOf(promisedOn(["2027-02-06", "2027-02-10", "2027-02-14", "2027-02-18", "2027-02-26", "2027-03-02", "2027-04-07"]), "promise")).toContain("month-dates one");
});

test("2028년 2월의 날은 월별로 보기와 풀이의 판에도 칸이 있음", () => {
  const items = itemsOf(promisedOn(["2027-02-14", "2028-02-04"]));
  const promise = items.find(({ when }) => when.key === "promise");
  if (promise === undefined) throw new Error("약속의 날이 없음");
  for (const months of [specialMonths(items, madeOn(ME)), whenMonths(promise.when, madeOn(ME))]) {
    expect(months.find(({ key }) => key === "2028-02")?.pieces.map(({ start }) => start)).toEqual(["2028-02-04"]);
  }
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
