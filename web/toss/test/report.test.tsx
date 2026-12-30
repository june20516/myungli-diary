import me from "@examples/new-year-report-me.json";
import mom from "@examples/new-year-report-mom.json";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { t } from "../src/copy/ko.ts";
import { monthIndexOf } from "../src/report/months.tsx";
import { ReportBody } from "../src/report/report.tsx";
import type { NewYearReport, ReportTag } from "../src/report/types.ts";
import { periodText, plain, weekdayText } from "../src/report/words.ts";

const REPORT = me.newYear as NewYearReport;
const render = (report: NewYearReport, name = "하늘") => renderToStaticMarkup(<ReportBody name={name} report={report} today="2027-07-10" after={null} />);
function without<T extends object, K extends keyof T>(value: T, key: K): Omit<T, K> {
  const copy = { ...value };
  Reflect.deleteProperty(copy, key);
  return copy;
}
const titles = (html: string) => [...html.matchAll(/<h2[^>]*>([^<]*)/g)].map(([, title]) => title);
const PARTS = ["nature", "decade"] as const;
const LATER_PARTS = ["topic", "month", "calendar", "special", "same"] as const;
/** 올해의 제목은 그 사람의 글입니다. */
const headsOf = (report: NewYearReport) => [
  ...PARTS.map((part) => t(`toss-report.${part}.section.head`)), plain(report.theme.title), ...LATER_PARTS.map((part) => t(`toss-report.${part}.section.head`)),
];

test.each([["나", me], ["엄마", mom]])("%s의 견본 응답이 모든 항목으로 그려짐", (_, example) => {
  const html = render(example.newYear as NewYearReport, example.name);
  expect(titles(html)).toEqual(headsOf(example.newYear as NewYearReport));
  expect(html).toContain(`${example.name}의 2027년`);
  expect(html).not.toContain("undefined");
});

test("없는 항목만 빠지고 나머지는 그대로", () => {
  const rest = without(without(REPORT, "rarity"), "tags");
  const html = render({ ...rest, specialDays: {}, daeun: { paragraphs: REPORT.daeun.paragraphs }, theme: { ...REPORT.theme, meetings: [] } });
  expect(titles(html)).toEqual(headsOf(REPORT).slice(0, 6));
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

test("오늘이 든 달을 고르고, 이 해가 아니면 첫 달", () => {
  expect(monthIndexOf(REPORT.months, "2026-12-29")).toBe(0);
  const july = REPORT.months[monthIndexOf(REPORT.months, "2027-07-10")];
  if (july === undefined) throw new Error("견본에 7월이 없음");
  expect(july.start.slice(0, 7)).toBe("2027-07");
  expect(render(REPORT)).toContain(`<h3 class="big">${periodText(july)}</h3>`);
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
  const meeting = { text: { segments: [{ text: "만남 이야기" }] } };
  const months = REPORT.months.map((month) => without(month, "meeting"));
  expect(render({ ...REPORT, months })).not.toContain("만남 이야기");
  const html = render({ ...REPORT, months: months.map((month) => ({ ...month, meeting })) });
  expect(html.match(/<\/div><p class="small quiet">만남 이야기<\/p>/g)).toHaveLength(1);
});

test("늦게 만든 리포트: 눈여겨볼 달이 없으면 띠에 주제 이름만", () => {
  expect(render(REPORT)).toContain('class="twelve"');
  const html = render({ ...REPORT, topics: REPORT.topics.map((topic) => ({ ...topic, notableMonths: [] })) });
  expect(html).not.toContain('class="twelve"');
  expect(html).toContain(`<h3 class="big">${t("toss-report.topic.item.title.work")}</h3>`);
});

test("올해가 10년 가운데 몇째 해인지", () => {
  const { daeun } = REPORT;
  const at = (startYear: number) => render({ ...REPORT, daeun: { ...daeun, period: { pillar: { stem: "jeong", branch: "mi" }, startYear, endYear: startYear + 9 } } });
  expect(at(2027)).toContain(t("toss-report.decade.place.note", { n: "첫째" }));
  expect(at(2018)).toContain(t("toss-report.decade.place.note", { n: "열째" }));
});

test("만남의 그림: 합은 이어진 선, 부딪힘은 끊긴 선, 모르는 자리면 그림 없이 글만", () => {
  const linesOf = (kind: string, natalPosition: string) => {
    const html = render({ ...REPORT, theme: { ...REPORT.theme, meetings: [{ kind, natalPosition, text: { segments: [{ text: "만남" }] } }] } });
    expect(html).toContain("만남");
    return html.match(/<line /g)?.length ?? 0;
  };
  expect(linesOf("branch_hap", "day_branch")).toBe(1);
  expect(linesOf("chung", "day_branch")).toBe(3);
  expect(linesOf("chung", "elsewhere")).toBe(0);
});

/** 견본의 이름표 가운데 앞의 셋은 날이고 하나는 한 해 내내입니다. 이어지는 기간은 견본에 없어 여기서 만듭니다. */
const TAGS = REPORT.tags ?? [];
const RUN: ReportTag = {
  kind: "no_caution_run", family: "timing", title: { segments: [{ text: "조심할 날이 없는 기간" }] }, text: { segments: [{ text: "기간의 글" }] },
  dates: [], count: { value: 32, unit: "day" }, period: { start: "2027-09-02", end: "2027-10-03" },
};
const tagged = (tags: readonly ReportTag[]) => render({ ...REPORT, tags });

test("이름표: 있는 만큼만 차례대로, 0개이거나 필드가 없으면 자리도 없음", () => {
  expect(TAGS).toHaveLength(4);
  const html = tagged(TAGS);
  const places = TAGS.map(({ title }) => html.indexOf(`<h3 class="big">${plain(title)}</h3>`));
  expect(places).not.toContain(-1);
  expect(places).toEqual([...places].sort((a, b) => a - b));
  expect(tagged([])).toBe(render(without(REPORT, "tags")));
  expect(tagged([])).not.toContain("tag-lines");
});

test("이름표의 날 수: 흩어진 날, 이어지는 날, 한 해 내내", () => {
  const html = tagged([...TAGS, RUN]);
  expect(html).toContain(t("toss-report.special.tag.count.label.times", { n: 22 }));
  expect(html).toContain(t("toss-report.special.tag.count.label.days", { n: 32 }));
  expect(html).toContain(t("toss-report.special.tag.count.label.year"));
  expect(tagged([{ ...RUN, kind: "good_months_run", count: { value: 3, unit: "month" } }])).toContain(t("toss-report.special.tag.count.label.months", { n: 3 }));
});

test("이름표: 비율이 없으면 그 줄이 없고, 모르는 갈래는 건너뛰고, 모르는 종류는 보임", () => {
  const [first] = TAGS;
  if (first === undefined) throw new Error("견본에 이름표가 없음");
  expect(tagged([first])).toContain(t("toss-report.special.tag.rare.label", { n: 20 }));
  expect(tagged([without(first, "rarity")])).not.toContain(t("toss-report.special.tag.rare.label", { n: 20 }));
  expect(tagged([{ ...first, family: "weather" }])).toBe(tagged([]));
  expect(tagged([{ ...first, kind: "brand_new" }])).toContain(plain(first.title));
});

test("이름표의 비율은 3명 중 1명부터 적음", () => {
  const [first] = TAGS;
  if (first === undefined) throw new Error("견본에 이름표가 없음");
  const rare = (oneIn: number) => t("toss-report.special.tag.rare.label", { n: oneIn });
  expect(tagged([{ ...first, rarity: { oneIn: 3 } }])).toContain(rare(3));
  expect(tagged([{ ...first, rarity: { oneIn: 2 } }])).not.toContain(rare(2));
});

test("한 해 내내인 이름표의 막대는 높이가 모두 같고 띠를 넘지 않음", () => {
  const wholeYear = TAGS.filter(({ kind }) => kind === "gwiin_year");
  const svg = /<svg class="lines tag-lines".*?<\/svg>/.exec(tagged(wholeYear))?.[0] ?? "";
  const bars = [...svg.matchAll(/<rect class="day" x="([\d.]+)" y="[\d.]+" width="3" height="([\d.]+)"/g)];
  expect(bars).toHaveLength(73);
  expect(new Set(bars.map(([, , height]) => height)).size).toBe(1);
  expect(Number(bars.at(-1)?.[1]) + 3).toBeLessThanOrEqual(366);
});

test("달력 고르기: 한 해 내내인 이름표와 날을 다 모르는 이름표는 버튼이 없음", () => {
  const buttons = (tags: readonly ReportTag[]) => /<div class="marks">(.*?)<\/div>/.exec(tagged(tags))?.[1]?.match(/<button/g)?.length;
  expect(buttons([])).toBe(4);
  expect(buttons(TAGS)).toBe(7);
  expect(buttons([...TAGS, RUN].map((tag) => without(tag, "allDates")))).toBe(5);
});

test("날짜: 요일, 2028년에는 해를 붙임", () => {
  expect(weekdayText("2027-07-27")).toBe("7월 27일 화요일");
  expect(periodText({ start: "2027-11-08", end: "2027-12-06" })).toBe("11월 8일 ~ 12월 6일");
  expect(periodText({ start: "2027-12-07", end: "2028-01-05" })).toBe("12월 7일 ~ 2028년 1월 5일");
  expect(periodText({ start: "2028-01-06", end: "2028-02-04" })).toBe("2028년 1월 6일 ~ 2월 4일");
});
