import me from "@examples/new-year-report-me.json";
import mom from "@examples/new-year-report-mom.json";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { t } from "../src/copy/ko.ts";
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
const ALL = (["nature", "decade", "year", "topic", "month", "calendar", "special", "same"] as const).map((part) => t(`toss-report.${part}.section.head`));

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
  expect(html).not.toContain("년 정미 대운");
  expect(html).not.toContain('href="#days"');
});

test("모르는 주제는 건너뛰고, 시간을 모르면 빈칸", () => {
  const pillars = without(REPORT.natal.pillars, "hour");
  const html = render({ ...REPORT, natal: { ...REPORT.natal, pillars }, topics: [...REPORT.topics, { topic: "travel", paragraphs: [{ segments: [{ text: "새 주제" }] }], notableMonths: [] }] });
  expect(html).not.toContain("새 주제");
  expect(html).toContain(t("toss-report.nature.time-unknown.label"));
});

test("희소성: 1명도 안 될 때의 말", () => {
  const rarity = { oneIn: 12_000, under: true, text: { segments: [{ text: "계산" }] } };
  expect(render({ ...REPORT, rarity })).toContain(t("toss-report.same.count.title.under", { n: "12,000" }));
});

test("오늘이 든 달을 펼치고, 이 해가 아니면 첫 달", () => {
  expect(monthIndexOf(REPORT.months, "2026-12-29")).toBe(0);
  const july = monthIndexOf(REPORT.months, "2027-07-10");
  expect(REPORT.months[july]?.start.slice(0, 7)).toBe("2027-07");
  expect(render(REPORT).match(/<details open/g)).toHaveLength(1);
});

test("눈여겨볼 달의 이름표: 몸과 마음만 다른 말", () => {
  const busy = { kind: "busy", start: "2027-05-06", end: "2027-06-05" } as const;
  const labelsOf = (topic: string) => {
    const html = render({ ...REPORT, topics: [{ topic, paragraphs: [], notableMonths: [busy] }] });
    return (["busy", "restBusy"] as const).filter((label) => html.includes(t(`toss-report.topic.month.label.${label}`)));
  };
  expect(labelsOf("work")).toEqual(["busy"]);
  expect(labelsOf("rest")).toEqual(["restBusy"]);
});

test("달의 만남은 있는 달에만 풀이 아래에 따로 놓임", () => {
  const months = REPORT.months.map((month) => without(month, "meeting"));
  const [first, ...rest] = months;
  if (first === undefined) throw new Error("견본에 달이 없음");
  expect(render({ ...REPORT, months })).not.toContain('class="meeting"');
  const html = render({ ...REPORT, months: [{ ...first, meeting: { text: { segments: [{ text: "만남 이야기" }] } } }, ...rest] });
  expect(html.match(/<p class="read(?: rest)?">[^<]*<\/p><p class="meeting">만남 이야기<\/p>/g)).toHaveLength(1);
});

test("날짜: 요일, 2028년에는 해를 붙임", () => {
  expect(weekdayText("2027-07-27")).toBe("7월 27일 화요일");
  expect(periodText({ start: "2027-11-08", end: "2027-12-06" })).toBe("11월 8일 ~ 12월 6일");
  expect(periodText({ start: "2027-12-07", end: "2028-01-05" })).toBe("12월 7일 ~ 2028년 1월 5일");
  expect(periodText({ start: "2028-01-06", end: "2028-02-04" })).toBe("2028년 1월 6일 ~ 2월 4일");
});
