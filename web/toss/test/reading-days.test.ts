import me from "@examples/new-year-report-me.json";
import { expect, test } from "vitest";
import { REPORTS } from "../preview/reports.ts";
import type { NewYearReport } from "../src/report/types.ts";
import { readingDays } from "../src/state/reading-days.ts";

const total = ({ calendar: { counts } }: NewYearReport) => Object.values(counts).reduce((sum, count) => sum + count, 0);

test("2027년 2월 4일까지는 366일 모두, 그 뒤는 오늘부터 마지막 날까지", () => {
  expect(readingDays("2026-12-30")).toEqual({ kind: "full", days: 366 });
  expect(readingDays("2027-02-04")).toEqual({ kind: "full", days: 366 });
  expect(readingDays("2027-02-05")).toEqual({ kind: "late", days: 365 });
  expect(readingDays("2028-02-04")).toEqual({ kind: "late", days: 1 });
});

test("사기 전에 적은 날 수가 리포트 달력의 날 수를 더한 것과 같음", () => {
  expect(readingDays("2026-12-30").days).toBe(total(me.newYear as NewYearReport));
  expect(readingDays("2027-07-01").days).toBe(total(REPORTS.july));
  expect(readingDays("2027-11-15").days).toBe(total(REPORTS.november));
});
