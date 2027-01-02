import me from "@examples/new-year-report-me.json";
import mom from "@examples/new-year-report-mom.json";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { t } from "../src/copy/ko.ts";
import { REPORTS, withOneGoodMonth } from "../preview/reports.ts";
import { SpokenLevels } from "../src/report/calendar.tsx";
import { monthIndexOf } from "../src/report/months.tsx";
import { inNameOrder } from "../src/report/overview.tsx";
import { ReportBody } from "../src/report/report.tsx";
import { specialItems } from "../src/report/special.tsx";
import type { NewYearReport, ReportTag } from "../src/report/types.ts";
import { madeOn } from "../src/report/when.ts";
import { periodText, plain } from "../src/report/words.ts";

const REPORT = me.newYear as NewYearReport;
const render = (report: NewYearReport, name = "하늘", today = "2027-07-10") => renderToStaticMarkup(<ReportBody name={name} report={report} today={today} after={null} />);
function without<T extends object, K extends keyof T>(value: T, key: K): Omit<T, K> {
  const copy = { ...value };
  Reflect.deleteProperty(copy, key);
  return copy;
}
/** 태그와 날짜 사이의 묶음을 뺀 글 */
const wordsOf = (html: string) => html.replaceAll(/<[^>]*>/g, "");
const titles = (html: string) => [...html.matchAll(/<h2[^>]*>([^<]*)/g)].map(([, title]) => title);
const YEAR_PARTS = ["nature", "decade"] as const;
const LATER_PARTS = ["topic", "month", "calendar"] as const;
const headOf = (part: "nature" | "decade" | "topic" | "month" | "calendar" | "special" | "same" | "closing" | "glance") => t(`toss-report.${part}.section.head`);
/** 올해의 제목은 그 사람의 글입니다. */
const headsOf = (report: NewYearReport, { hasSpecial = true, hasRarity = true } = {}) => [
  ...(report.glance === undefined ? [] : [headOf("glance")]),
  ...(hasSpecial ? [headOf("special")] : []),
  ...YEAR_PARTS.map(headOf), plain(report.theme.title), ...LATER_PARTS.map(headOf),
  ...(hasSpecial ? [t("toss-report.special.readings.head")] : []),
  ...(hasRarity ? [headOf("same")] : []),
  headOf("closing"),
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
  expect(titles(html)).toEqual(headsOf(REPORT, { hasSpecial: false, hasRarity: false }));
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

test("눈여겨볼 달이 없으면 주제의 달 칸도 없음", () => {
  const cellRows = (html: string) => html.match(/class="month-cells ribbon"/g)?.length;
  // 주제 넷과 한눈에
  expect(cellRows(render(REPORT))).toBe(5);
  const html = render({ ...REPORT, topics: REPORT.topics.map((topic) => ({ ...topic, notableMonths: [] })) });
  expect(cellRows(html)).toBe(1);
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

test("이름표: 있는 만큼 목록과 같은 차례로, 0개이거나 필드가 없으면 자리도 없음", () => {
  expect(TAGS).toHaveLength(4);
  const html = tagged(TAGS);
  const titles = inNameOrder(specialItems(REPORT, TAGS, madeOn(REPORT))).map(({ when }) => when.title);
  const places = titles.map((title) => html.indexOf(`<h3 class="big">${title}</h3>`));
  expect(places).not.toContain(-1);
  expect(places).toEqual([...places].sort((a, b) => a - b));
  expect(tagged([])).toBe(render(without(REPORT, "tags")));
  expect(tagged([])).not.toContain("tag-lines");
});

test("이름표의 날 수: 흩어진 날, 이어지는 날, 한 해 내내", () => {
  const html = tagged(WITH_RUN);
  const [first] = TAGS;
  if (first === undefined) throw new Error("견본에 이름표가 없음");
  expect(tagged([{ ...first, allDates: ["2027-03-02", "2027-05-09", "2028-02-04"] }])).toContain(t("toss-report.special.tag.count.label.times", { n: 3 }));
  expect(html).toContain(t("toss-report.special.tag.count.label.days", { n: 32 }));
  expect(html).toContain(t("toss-report.special.tag.count.label.year"));
  expect(tagged([{ ...RUN, kind: "good_months_run", count: { value: 3, unit: "month" } }])).toContain(t("toss-report.special.tag.count.label.months", { n: 3 }));
});

test("이름표: 비율이 없으면 그 줄이 없고, 모르는 갈래는 건너뛰고, 모르는 종류는 보임", () => {
  const [first] = TAGS;
  if (first === undefined) throw new Error("견본에 이름표가 없음");
  const rare = t("toss-report.special.tag.rare.label", { n: 20 });
  expect(tagged([{ ...first, rarity: { oneIn: 20 } }])).toContain(rare);
  expect(tagged([without(first, "rarity")])).not.toContain(rare);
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

test("날짜로 찾기: 등급 셋의 단추에 날 수가 있고, 처음 고른 등급의 날짜가 그 수만큼", () => {
  for (const report of [REPORT, REPORTS.november]) {
    const html = render(report);
    const calendar = html.slice(html.indexOf('id="calendar"'));
    const buttons = [...(/<div class="views three">(.*?)<\/div>/.exec(calendar)?.[1] ?? "").matchAll(/<button.*?<\/button>/g)].map(([button]) => button);
    const { veryGood, good, caution } = report.calendar.counts;
    expect(buttons.map((button) => /<small>(\d+)일/.exec(button)?.[1])).toEqual([veryGood, good, caution].map(String));
    expect(buttons.map((button) => button.includes('aria-pressed="true"'))).toEqual([true, false, false]);
    const [, board = ""] = calendar.split('class="board grades"');
    expect(board.slice(0, board.indexOf("</section>")).match(/<small>\([일월화수목금토]\)/g)).toHaveLength(veryGood);
  }
});

test("날짜: 요일, 2028년에는 해를 붙임", () => {
  expect(periodText({ start: "2027-11-08", end: "2027-12-06" })).toBe("11월 8일 ~ 12월 6일");
  expect(periodText({ start: "2027-12-07", end: "2028-01-05" })).toBe("12월 7일 ~ 2028년 1월 5일");
  expect(periodText({ start: "2028-01-06", end: "2028-02-04" })).toBe("2028년 1월 6일 ~ 2월 4일");
});

const glanceOf = (html: string) => /<div class="glance">.*?<section/.exec(html)?.[0] ?? "";

test("한눈에: 늘 석 줄이고, 꼽을 달이 없으면 달 이름도 '가장'도 없이 글만", () => {
  const early = glanceOf(render(REPORTS.early));
  const none = glanceOf(render(REPORTS.nothingSpecial));
  for (const item of ["goodMany", "cautionMany", "remember"] as const) expect(none).toContain(t(`toss-report.glance.item.label.${item}`));
  for (const item of ["good", "caution"] as const) expect(none).not.toContain(t(`toss-report.glance.item.label.${item}`));
  expect(early).toContain('<p class="big">');
  expect(none).not.toContain('<p class="big">');
});

const ONE_GOOD = withOneGoodMonth();
const monthsShown = (html: string) => [...html.matchAll(/<p class="big">([^<]*)<span class="spoken">, <\/span><small>/g)].map(([, name]) => name);

test("한눈에: 좋은 때는 늘 '가장'이고 조심할 때는 모두 적으면 '가장'이 아니며, 비슷한 달은 날짜 순서로 저마다 글이 있음", () => {
  const one = glanceOf(render(ONE_GOOD));
  expect(monthsShown(one)).toEqual(["12월", "4월", "7월"]);
  expect(one).toContain(t("toss-report.glance.item.label.good"));
  expect(one).not.toContain(t("toss-report.glance.item.label.caution"));
  expect(one).toContain(t("toss-report.glance.item.label.cautionMany"));
  const similar = glanceOf(render(REPORTS.similar));
  expect(monthsShown(similar)).toEqual(["2월", "11월", "12월", "4월", "7월"]);
  const moreOn = (today: string) => moreMonths(glanceOf(render(REPORTS.similar, "하늘", today)));
  expect(moreOn("2027-02-10")).toEqual([["fair", "3월"]]);
  expect(moreOn("2027-04-05")).toEqual([]);
  // 만든 날에 이미 지난 달은 여는 날과 상관없이 칠하지 않습니다.
  const [cells = ""] = render(REPORTS.november, "하늘", "2027-01-02").split('class="month-cells ribbon"')[1]?.split("</div>") ?? [];
  expect(cells.match(/class=" gone"/g)).toHaveLength(9);
  expect(similar).toContain(plain(REPORTS.similar.glance?.good.similar?.text ?? { segments: [] }));
  expect(similar.match(/<p class="name">/g)).toHaveLength(6);
  expect(similar).toContain(`>${t("toss-report.glance.item.label.good")}<`);
});

test("한눈에: 이어진 조심할 달은 한 덩이이고, 적지 않은 달이 남으면 '가장'과 함께 그달을 한 줄로 적음", () => {
  if (ONE_GOOD.glance === undefined) throw new Error("견본에 한눈에가 없음");
  const caution = { ...ONE_GOOD.glance.caution, periods: [{ start: "2027-07-08", end: "2027-10-08" }] };
  const html = glanceOf(render({ ...ONE_GOOD, glance: { ...ONE_GOOD.glance, caution } }, "하늘", "2027-02-10"));
  expect(monthsShown(html)).toEqual(["12월", "7월 ~ 9월"]);
  expect(wordsOf(html)).toContain("7월 8일 ~ 10월 8일");
  expect(html).toContain(t("toss-report.glance.item.label.caution"));
  expect(moreMonths(html)).toEqual([["fair", "2월, 3월, 11월"], ["caution", "4월"]]);
});

test("한눈에: 떨어진 조심할 때가 둘이면 머리말 뒤에 기간마다 그 기간의 글", () => {
  const [april, july] = REPORT.months.filter(({ flow }) => flow === "caution");
  if (april === undefined || july === undefined || REPORT.glance === undefined) throw new Error("견본에 조심할 달 둘이 없음");
  const words = (text: string) => ({ segments: [{ text }] });
  const periods = [april, july].map(({ start, end }) => ({ start, end }));
  const caution = { start: july.start, end: july.end, text: words("칠월의 글"), periods, similar: { text: words("두 번이에요."), months: [{ start: april.start, end: april.end, text: words("사월의 글") }] } };
  const html = wordsOf(glanceOf(render({ ...REPORT, glance: { ...REPORT.glance, caution } })));
  const places = ["두 번이에요.", "4월 5일 ~", "사월의 글", "7월 8일 ~", "칠월의 글"].map((text) => html.indexOf(text));
  expect(places).not.toContain(-1);
  expect(places).toEqual([...places].sort((a, b) => a - b));
});

/** 글 없이 이름과 달만 적은 줄 */
const moreMonths = (html: string) => [...html.matchAll(/class="glance-more">.*?month-sign (\w+)".*?<span>([^<]*)<\/span>/g)].map(([, tone, names]) => [tone, names]);

test.each(Object.entries(REPORTS).map(([name, report]): [string, NewYearReport] => [name, report]))("한눈에의 칸과 열두 달의 단추에서 같은 달은 같은 표시이고, 범례는 늘 셋: %s", (_, report) => {
  const html = render(report);
  const [, pick = ""] = html.split('class="pick months12"');
  const buttons = [...pick.slice(0, pick.indexOf("</div>")).matchAll(/<button[^>]*class="(\w+)"/g)].map(([, tone]) => tone);
  const [, cells = ""] = html.split('class="month-cells ribbon"');
  const tones = [...cells.slice(0, cells.indexOf("</div>")).matchAll(/<i class="([^"]*)"/g)].map(([, tone = ""]) => (tone.trim() === "gone" ? "neutral" : tone));
  if (buttons.length > 0 && report.glance !== undefined) expect(tones.slice(-buttons.length)).toEqual(buttons);
  const key = /id="months".*?<p class="key small">(.*?)<\/p>/.exec(html)?.[1] ?? "";
  expect([...key.matchAll(/month-sign (\w+)/g)].map(([, tone]) => tone)).toEqual(["good", "fair", "caution"]);
});

test("한눈에: 남은 달에 좋은 달이 없으면 남은 날 가운데 가장 좋은 날, 그날도 없으면 글만", () => {
  const html = glanceOf(render(REPORTS.noGoodLeft));
  expect(html).toContain(t("toss-report.glance.item.label.bestDay"));
  expect(html).toContain('11월 30일<span class="spoken">, </span><small>화요일');
  expect(html).toContain(`${t("toss-report.glance.item.label.passed")} 6월, 6월 6일 ~ 7월 7일`);
  const none = glanceOf(render({ ...REPORTS.noGoodLeft, specialDays: {} }));
  expect(none).toContain(t("toss-report.glance.item.label.goodMany"));
  // 남는 달은 조심할 달뿐입니다.
  expect(monthsShown(none)).toEqual(["11월 ~ 2028년 1월"]);
});

test("비슷한 달이 셋을 넘는 사람: 꼽은 셋만 저마다 글과 함께", () => {
  expect(monthsShown(glanceOf(render(REPORTS.earth)))).toEqual(["7월", "9월", "2028년 1월", "2월 ~ 3월"]);
});

test("그날에만 붙는 한마디는 값이 있는 날에만", () => {
  const { specialDays: { best, trip, promise }, tags } = REPORTS.similar;
  const notes = [best, trip, tags?.[0], promise].map((item) => plain(item?.note ?? { segments: [] }));
  for (const note of notes) {
    expect(note).not.toBe("");
    expect(render(REPORTS.similar)).toContain(note);
    expect(render(REPORT)).not.toContain(note);
  }
});

test("한눈에가 없는 앞 리포트: 제목도 항목 띠의 칸도 없음", () => {
  const html = render(REPORTS.old);
  expect(html).not.toContain(t("toss-report.glance.section.head"));
  expect(html).not.toContain('href="#glance"');
  expect(html).not.toContain(t("toss-report.month.past.label"));
});

const pickersOf = (html: string) => [...html.matchAll(/<div class="pick.*?<\/div>/g)].map(([group]) => group);

test("지나온 달: 남은 달 뒤에 모으고 흐름의 색이 없음", () => {
  const [remaining = "", past = ""] = pickersOf(render(REPORTS.july));
  expect(remaining.match(/<button/g)).toHaveLength(8);
  expect(remaining.match(/class="(good|neutral|caution)"/g)).toHaveLength(8);
  expect(past.match(/<button/g)).toHaveLength(4);
  expect(past).not.toMatch(/<button[^>]*class=/);
});

test("남은 달이 셋이면 고르지 않고 모두 펼치고, 범례는 첫 달력 아래에만 있음", () => {
  const html = render(REPORTS.november);
  expect(pickersOf(html)).toHaveLength(1);
  expect(html.match(/class="month-head"/g)).toHaveLength(3);
  expect(html.match(/class="key small"/g)).toHaveLength(1);
  expect(html).not.toContain(t("toss-report.month.pick.note"));
  expect(html).not.toContain(t("toss-report.month.next.cta"));
});

test("날짜로 찾기: 남은 날이 없는 등급은 단추가 없고 다음 등급이 골라져 있음", () => {
  const { counts } = REPORTS.nothingSpecial.calendar;
  expect([counts.veryGood, counts.good, counts.caution]).toEqual([0, 0, 0]);
  const withCautionOnly = render({ ...REPORT, calendar: { ...REPORT.calendar, counts: { ...REPORT.calendar.counts, veryGood: 0, good: 0 } } });
  expect(withCautionOnly.match(/<button[^>]*aria-pressed="true"><span><i class="cell/g)).toHaveLength(1);
  const html = render(REPORTS.nothingSpecial);
  expect(html).not.toContain('class="views three"');
  expect(html).not.toContain('class="board grades"');
});

test("태어난 해의 글은 그런 사람에게만", () => {
  const { yearNote } = REPORTS.beforeIpchun.natal;
  if (yearNote === undefined) throw new Error("견본에 태어난 해의 글이 없음");
  expect(render(REPORTS.beforeIpchun)).toContain(plain(yearNote));
  expect(render(REPORT)).not.toContain(plain(yearNote));
});

test("열두 달의 달력: 특별한 날에는 소품이, 아래 목록에는 그 이름이 있고, 길게 이어지는 때는 없음", () => {
  const html = render(REPORTS.early, "하늘", "2027-01-02");
  const month = html.slice(html.indexOf('id="month"'), html.indexOf('id="calendar"'));
  expect(month).toMatch(/<b class="props"><img class="prop" src="[^"]+" alt=""/);
  expect(month).toContain(t("toss-report.month.days.title"));
  const yearLong = (REPORTS.early.tags ?? []).find(({ kind }) => kind === "gwiin_year");
  if (yearLong === undefined) throw new Error("견본에 한 해 내내가 없음");
  expect(month).not.toContain(plain(yearLong.title));
});

test("한 달의 날짜 달력: 도중에 달이 바뀌는 날에만 달 이름이 붙음", () => {
  const [, calendar = ""] = render(REPORT).split('class="days7"');
  const days = calendar.slice(0, calendar.indexOf("</div>"));
  expect([...days.matchAll(/<small>(\d+월)<\/small>(\d+)/g)].map(([, month, day]) => [month, day])).toEqual([["8월", "1"]]);
});

test("낭독기로 읽는 한 달의 날짜: 달이 바뀌면 달 이름을, 2028년이면 해도 붙임", () => {
  const spoken = (levels: readonly (readonly [string, "good" | "caution" | "neutral"])[]) => renderToStaticMarkup(<SpokenLevels days={levels.map(([date, luckLevel]) => ({ date, luckLevel }))} />);
  expect(spoken([["2027-02-14", "good"], ["2027-02-22", "good"], ["2027-03-01", "neutral"], ["2027-03-04", "good"], ["2027-03-05", "caution"]])).toContain(">잘 풀림 2월 14, 22일, 3월 4일. 조심 3월 5일<");
  expect(spoken([["2027-12-20", "good"], ["2028-01-03", "good"]])).toContain(">잘 풀림 12월 20일, 2028년 1월 3일<");
});

test("특별한 날이 하나도 없으면 모아 보는 곳과 풀이, 항목 띠의 칸이 모두 없음", () => {
  const html = render(REPORTS.nothingSpecial);
  expect(titles(html)).not.toContain(t("toss-report.special.section.head"));
  expect(html).not.toContain('href="#days"');
  expect(titles(html)).not.toContain(t("toss-report.special.readings.head"));
});

test("가장 좋은 날만 없으면 그 자리만 빠짐", () => {
  const html = render(REPORTS.noBest);
  expect(html).not.toContain(t("toss-report.special.best.title"));
  expect(html).not.toContain('id="best"');
  expect(html).toContain('id="trip"');
  expect(titles(html)).toContain(t("toss-report.special.section.head"));
});

test("가장 좋은 날이 2028년이면 제목에서 2027년을 말하지 않고 날짜에 해를 붙임", () => {
  const html = render(REPORTS.bestIn2028);
  expect(html).toContain(t("toss-report.special.best.next.title"));
  expect(html).not.toContain(t("toss-report.special.best.title"));
  expect(html).toContain('2028년 1월 13일');
});

test("늦게 만든 리포트의 가장 좋은 날은 남은 날에서만 고른 것이라 제목에서 2027년을 말하지 않음", () => {
  for (const report of [REPORTS.july, REPORTS.november]) {
    const html = render(report);
    expect(html).toContain(t("toss-report.special.best.next.title"));
    expect(html).not.toContain(t("toss-report.special.best.title"));
  }
  expect(render(REPORTS.earth)).toContain(t("toss-report.special.best.title"));
});

test("주제의 달이 한 해의 달과 다르다는 글은 실제로 다를 때만, 주제의 맨 앞에", () => {
  const note = t("toss-report.topic.basis.note");
  const [before = "", after = ""] = render(REPORTS.early).split(note);
  expect(before).toContain(headOf("topic"));
  expect(after).toContain(t("toss-report.topic.item.title.work"));
  const flowAt = (start: string) => REPORT.months.find((month) => month.start === start)?.flow;
  const agreeing = REPORT.topics.map((topic) => ({ ...topic, notableMonths: topic.notableMonths.filter(({ kind, start }) => flowAt(start) === kind) }));
  expect(render({ ...REPORT, topics: agreeing })).not.toContain(note);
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

test("한눈에의 달 이름과 기간 사이에서 낭독기가 쉬어 읽음", () => {
  expect(wordsOf(render(REPORTS.sameDates))).toContain("5월, 5월 6일 ~ 6월 5일");
});

test("범례의 말은 달 칸 아래에서는 달의 이름, 날짜 달력 아래에서는 날의 이름", () => {
  const keys = [...render(REPORTS.early).matchAll(/<p class="key small">(.*?)<\/p>/g)].map(([, key = ""]) => wordsOf(key));
  expect(keys.slice(0, 2)).toEqual([
    t("toss-report.month.key.label.best") + t("toss-report.month.key.label.good") + t("toss-report.month.key.label.caution"),
    t("toss-report.month.key.label.dayBest") + t("toss-report.month.key.label.dayGood") + t("toss-report.month.key.label.dayCaution"),
  ]);
});
