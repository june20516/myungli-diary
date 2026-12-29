import me from "@examples/new-year-report-me.json";
import mom from "@examples/new-year-report-mom.json";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { monthIndexOf } from "../src/report/months.tsx";
import { ReportBody } from "../src/report/report.tsx";
import type { NewYearReport } from "../src/report/types.ts";
import { periodText, weekdayText } from "../src/report/words.ts";

const REPORT = me.newYear as NewYearReport;
const render = (report: NewYearReport, name = "하늘") => renderToStaticMarkup(<ReportBody name={name} report={report} today="2027-07-10" after={null} />);
function without<T extends object, K extends keyof T>(value: T, key: K): Omit<T, K> {
  const copy = { ...value };
  Reflect.deleteProperty(copy, key);
  return copy;
}
const titles = (html: string) => [...html.matchAll(/<h2[^>]*>([^<]*)/g)].map(([, title]) => title);
const ALL = ["타고난 사주", "지금 지나는 10년", "10년 만에 돌아온", "일, 돈, 관계, 몸과 마음", "열두 달의 흐름", "하루하루 달력", "특별한 날", "같은 2027년을 만나는 사람"];

test.each([["나", me], ["엄마", mom]])("%s의 견본 응답이 모든 항목으로 그려짐", (_, example) => {
  const html = render(example.newYear as NewYearReport, example.name);
  expect(titles(html)).toEqual(ALL);
  expect(html).toContain(`${example.name}의 2027년`);
  expect(html).not.toContain("undefined");
});

test("없는 항목만 빠지고 나머지는 그대로", () => {
  const rest = without(REPORT, "rarity");
  const html = render({ ...rest, specialDays: {}, daeun: { paragraphs: REPORT.daeun.paragraphs }, theme: { ...REPORT.theme, meetings: [] } });
  expect(titles(html)).toEqual(ALL.slice(0, 6));
  expect(html).not.toContain("대운</p>");
  expect(html).not.toContain('href="#special"');
});

test("모르는 주제는 건너뛰고, 시간을 모르면 빈칸", () => {
  const pillars = without(REPORT.natal.pillars, "hour");
  const html = render({ ...REPORT, natal: { ...REPORT.natal, pillars }, topics: [...REPORT.topics, { topic: "travel", paragraphs: [{ segments: [{ text: "새 주제" }] }], notableMonths: [] }] });
  expect(html).not.toContain("새 주제");
  expect(html).toContain("시간을 몰라요");
});

test("희소성: 1명도 안 될 때의 말", () => {
  const rarity = { oneIn: 12_000, under: true, text: { segments: [{ text: "계산" }] } };
  expect(render({ ...REPORT, rarity })).toContain("12,000명 중 1명도 안 돼요");
});

test("오늘이 든 달을 펼치고, 이 해가 아니면 첫 달", () => {
  expect(monthIndexOf(REPORT.months, "2026-12-29")).toBe(0);
  const july = monthIndexOf(REPORT.months, "2027-07-10");
  expect(REPORT.months[july]?.start.slice(0, 7)).toBe("2027-07");
  expect(render(REPORT).match(/<details open/g)).toHaveLength(1);
});

test("날짜: 요일, 2028년에는 해를 붙임", () => {
  expect(weekdayText("2027-07-27")).toBe("7월 27일 화요일");
  expect(periodText({ start: "2027-11-08", end: "2027-12-06" })).toBe("11월 8일 ~ 12월 6일");
  expect(periodText({ start: "2027-12-07", end: "2028-01-05" })).toBe("12월 7일 ~ 2028년 1월 5일");
  expect(periodText({ start: "2028-01-06", end: "2028-02-04" })).toBe("2028년 1월 6일 ~ 2월 4일");
});
