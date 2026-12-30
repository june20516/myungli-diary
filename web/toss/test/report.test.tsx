import me from "@examples/new-year-report-me.json";
import mom from "@examples/new-year-report-mom.json";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { t } from "../src/copy/ko.ts";
import { REPORTS } from "../preview/reports.ts";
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
/** 태그와 날짜 사이의 묶음을 뺀 글 */
const wordsOf = (html: string) => html.replaceAll(/<[^>]*>/g, "");
const titles = (html: string) => [...html.matchAll(/<h2[^>]*>([^<]*)/g)].map(([, title]) => title);
const PARTS = ["nature", "decade"] as const;
const LATER_PARTS = ["topic", "month", "calendar", "special", "same"] as const;
/** 올해의 제목은 그 사람의 글입니다. */
const headsOf = (report: NewYearReport) => [
  ...(report.glance === undefined ? [] : [t("toss-report.glance.section.head")]),
  ...PARTS.map((part) => t(`toss-report.${part}.section.head`)), plain(report.theme.title), ...LATER_PARTS.map((part) => t(`toss-report.${part}.section.head`)), t("toss-report.closing.section.head"),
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
  expect(titles(html)).toEqual([...headsOf(REPORT).slice(0, 7), t("toss-report.closing.section.head")]);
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
  const [, title = ""] = /class="month-head">.*?<h3 class="big">(.*?)<\/h3>/.exec(render(REPORT)) ?? [];
  expect(wordsOf(title)).toBe(periodText(july));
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
/** 이름표는 많아야 넷이라 마지막 하나를 바꿉니다. */
const WITH_RUN = [...TAGS.slice(0, 3), RUN];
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
  const html = tagged(WITH_RUN);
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

test("이름표의 비율은 5명 중 1명부터 적음", () => {
  const [first] = TAGS;
  if (first === undefined) throw new Error("견본에 이름표가 없음");
  const rare = (oneIn: number) => t("toss-report.special.tag.rare.label", { n: oneIn });
  expect(tagged([{ ...first, rarity: { oneIn: 5 } }])).toContain(rare(5));
  expect(tagged([{ ...first, rarity: { oneIn: 4 } }])).not.toContain(rare(4));
});

test("한 해 내내인 이름표의 막대는 높이가 모두 같고 띠를 넘지 않음", () => {
  const wholeYear = TAGS.filter(({ kind }) => kind === "gwiin_year");
  const svg = /<div class="tag-lines".*?<\/svg>/.exec(tagged(wholeYear))?.[0] ?? "";
  const bars = [...svg.matchAll(/<rect class="day" x="([\d.]+)" y="[\d.]+" width="3" height="([\d.]+)"/g)];
  expect(bars).toHaveLength(73);
  expect(new Set(bars.map(([, , height]) => height)).size).toBe(1);
  expect(Number(bars.at(-1)?.[1]) + 3).toBeLessThanOrEqual(366);
});

/** 달력의 버튼 줄마다 적힌 글. 등급 넷이 먼저이고 특별한 날이 다음입니다. */
const marksOf = (html: string) => [...html.matchAll(/<div class="marks">(.*?)<\/div>/g)].map(([, row = ""]) => [...row.matchAll(/<button.*?<\/button>/g)].map(([button]) => wordsOf(button)));

test("달력 고르기: 한 해 내내인 이름표와 날을 다 모르는 이름표는 버튼이 없음", () => {
  // 가장 좋은 날, 여행, 약속의 날은 늘 버튼이 있습니다.
  const labels = (tags: readonly ReportTag[]) => marksOf(tagged(tags))[1]?.slice(3);
  expect(labels([])).toEqual([]);
  expect(labels(TAGS)).toEqual(TAGS.filter(({ allDates }) => allDates !== undefined).map(({ title }) => plain(title)));
  expect(labels(WITH_RUN.map((tag) => without(tag, "allDates")))).toEqual([plain(RUN.title)]);
});

test("날짜: 요일, 2028년에는 해를 붙임", () => {
  expect(weekdayText("2027-07-27")).toBe("7월 27일 화요일");
  expect(periodText({ start: "2027-11-08", end: "2027-12-06" })).toBe("11월 8일 ~ 12월 6일");
  expect(periodText({ start: "2027-12-07", end: "2028-01-05" })).toBe("12월 7일 ~ 2028년 1월 5일");
  expect(periodText({ start: "2028-01-06", end: "2028-02-04" })).toBe("2028년 1월 6일 ~ 2월 4일");
});

const GLANCE_LABELS = (["good", "caution", "remember"] as const).map((item) => t(`toss-report.glance.item.label.${item}`));
const glanceOf = (html: string) => /<div class="glance">.*?<section/.exec(html)?.[0] ?? "";

test("한눈에: 늘 석 줄이고, 꼽을 달이 없으면 달 이름 없이 글만", () => {
  const early = glanceOf(render(REPORTS.early));
  const none = glanceOf(render(REPORTS.nothingSpecial));
  for (const label of GLANCE_LABELS) {
    expect(early).toContain(label);
    expect(none).toContain(label);
  }
  expect(early.match(/<p class="big">/g)).toHaveLength(2);
  expect(none).not.toContain('<p class="big">');
});

test("한눈에가 없는 앞 리포트: 제목도 항목 띠의 칸도 없음", () => {
  const html = render(REPORTS.old);
  expect(html).not.toContain(t("toss-report.glance.section.head"));
  expect(html).not.toContain('href="#glance"');
  expect(html).not.toContain(t("toss-report.month.past.label"));
});

test("지나온 달: 남은 달 뒤에 모으고 막대가 없으며, 앞 리포트에는 묶음이 없음", () => {
  const html = render(REPORTS.november);
  const [remaining = "", past = ""] = [...html.matchAll(/<div class="pick.*?<\/div>/g)].map(([group]) => group);
  expect(remaining.match(/<button/g)).toHaveLength(3);
  expect(remaining.match(/class="bar"/g)).toHaveLength(3);
  expect(past.match(/<button/g)).toHaveLength(9);
  expect(past).not.toContain('class="bar"');
});

test("특별한 날이 하나도 없으면 장과 항목 띠의 칸, 달력의 버튼 줄이 모두 없음", () => {
  const html = render(REPORTS.nothingSpecial);
  expect(titles(html)).not.toContain(t("toss-report.special.section.head"));
  expect(html).not.toContain('href="#days"');
  expect(marksOf(html)).toHaveLength(1);
  expect(html).not.toContain(t("toss-report.special.basis.note"));
});

test("가장 좋은 날만 없으면 그 자리와 버튼만 빠짐", () => {
  const html = render(REPORTS.noBest);
  expect(html).not.toContain(t("toss-report.special.best.title"));
  expect(marksOf(html)[1]?.[0]).toBe(t("toss-report.special.travel.title"));
  expect(titles(html)).toContain(t("toss-report.special.section.head"));
});

test("가장 좋은 날이 2028년이면 제목에서 2027년을 말하지 않고 날짜에 해를 붙임", () => {
  const html = render(REPORTS.bestIn2028);
  expect(html).toContain(t("toss-report.special.best.next.title"));
  expect(html).not.toContain(t("toss-report.special.best.title"));
  expect(html).toContain('<p class="big">2028년 1월 13일</p>');
});

test("기준이 다르다는 줄은 실제로 다를 때만", () => {
  const [monthNote, specialNote] = [t("toss-report.month.basis.note"), t("toss-report.special.basis.note")];
  expect(render(REPORTS.early)).toContain(monthNote);
  expect(render(REPORTS.early)).toContain(specialNote);
  const flowAt = (start: string) => REPORT.months.find((month) => month.start === start)?.flow;
  const agreeing = REPORT.topics.map((topic) => ({ ...topic, notableMonths: topic.notableMonths.filter(({ kind, start }) => flowAt(start) === kind) }));
  expect(render({ ...REPORT, topics: agreeing })).not.toContain(monthNote);
  const days = REPORT.calendar.days.map((day) => ({ ...day, luckLevel: "good" as const }));
  expect(render({ ...REPORT, calendar: { ...REPORT.calendar, days } })).not.toContain(specialNote);
});

test("7월 27일에는 달력의 등급이 함께 적힘", () => {
  const { sameName } = REPORT.specialDays;
  if (sameName === undefined) throw new Error("견본에 7월 27일이 없음");
  const rowOf = (luckLevel: "neutral" | "very_good") => {
    const html = render({ ...REPORT, specialDays: { ...REPORT.specialDays, sameName: { ...sameName, luckLevel } } });
    return html.slice(html.indexOf(t("toss-report.special.jeongmi.title"))).split('<p class="rest">')[0];
  };
  expect(rowOf("neutral")).toContain(t("toss-report.level.label.neutral"));
  expect(rowOf("very_good")).toContain(t("toss-report.level.label.veryGood"));
});

test("지나온 달에는 값이 있어도 만남을 내지 않음", () => {
  const [first] = REPORT.months;
  if (first === undefined) throw new Error("견본에 달이 없음");
  const withMeeting = (past: boolean) => render({ ...REPORT, months: [{ ...first, past, meeting: { text: { segments: [{ text: "만남 이야기" }] } } }] });
  expect(withMeeting(false)).toContain("만남 이야기");
  expect(withMeeting(true)).not.toContain("만남 이야기");
});
