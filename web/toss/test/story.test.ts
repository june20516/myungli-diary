import { pictureOf } from "@design/web/toss/story/picture.js";
import me from "@examples/new-year-report-me.json";
import { expect, test } from "vitest";
import { REPORTS, withOneGoodMonth } from "../preview/reports.ts";
import { t } from "../src/copy/ko.ts";
import { knownTags } from "../src/report/tags.ts";
import type { NewYearReport, ReportTag } from "../src/report/types.ts";
import { madeOn, whensOf } from "../src/report/when.ts";
import { propOf } from "../src/stickers/props.ts";
import { scenesOf } from "../src/story/scenes.ts";
import { hasSeenStory, markStorySeen } from "../src/story/seen.ts";
import { createFakeToss } from "../src/toss/fake.ts";
import { paceOf } from "../src/story/slow.ts";
import type { TossPort } from "../src/toss/port.ts";

const REPORT = me.newYear as NewYearReport;
const WITHOUT_RARITY = { ...REPORT };
Reflect.deleteProperty(WITHOUT_RARITY, "rarity");
const scenes = (report: NewYearReport) => scenesOf("하늘", report);
const kinds = (report: NewYearReport) => scenes(report).map(({ picture }) => picture.kind);
const [TAG] = REPORT.tags ?? [];
if (TAG === undefined) throw new Error("견본에 이름표가 없음");
const withTags = (...tags: readonly ReportTag[]): NewYearReport => ({ ...REPORT, tags });
const tagScenes = (...tags: readonly ReportTag[]) => scenes(withTags(...tags)).filter(({ key }) => key.startsWith("tag-"));

test("값이 없는 장면은 자리째 빠지고, 시작과 제목과 끝은 늘 있음", () => {
  expect(kinds(REPORT)).toEqual(["open", "theme", "tag", "tag", "tag", "tag", "tag", "trip", "best", "rarity", "end"]);
  expect(kinds(withTags())).toEqual(["open", "theme", "tag", "trip", "best", "rarity", "end"]);
  expect(kinds({ ...WITHOUT_RARITY, specialDays: {}, tags: [] })).toEqual(["open", "theme", "end"]);
});

/** 이름표의 차례대로인 소품 */
const tagProps = (REPORT.tags ?? []).map(propOf);

test("마지막 장면에 받은 소품이 모두 모이고, 이름표가 없으면 나머지만", () => {
  expect(scenes(REPORT).at(-1)?.picture).toEqual({ kind: "end", props: [...tagProps, "talk", "suitcase", "cup"] });
  expect(scenes(withTags()).at(-1)?.picture).toEqual({ kind: "end", props: ["talk", "suitcase", "cup"] });
});

test("모르는 종류는 갈래의 소품을 쓰고, 갈래도 모르면 장면이 빠짐", () => {
  expect(tagScenes({ ...TAG, kind: "new_kind", family: "money" })[0]?.picture).toMatchObject({ prop: "piggybank" });
  expect(tagScenes({ ...TAG, kind: "new_kind", family: "new_family" })).toEqual([]);
});

test("이어지는 기간은 시작과 끝을 적고, 한 해 내내이면 날짜가 없음", () => {
  const { kind, family, title, text } = TAG;
  const year = { kind, family, title, text };
  const period = { ...year, count: { value: 7, unit: "day" as const }, dates: [], period: { start: "2027-11-03", end: "2027-11-09" } };
  expect(tagScenes(period)[0]?.dates).toMatchObject([{ start: "2027-11-03", end: "2027-11-09" }]);
  expect(tagScenes({ ...year, dates: [] })[0]?.dates).toEqual([]);
});

test("첫머리의 이름표: 날짜는 셋까지만 적고 나머지는 수로, 때가 하나면 수를 적지 않음", () => {
  const allDates = ["2027-03-01", "2027-05-03", "2027-07-05", "2027-09-07", "2027-11-09"];
  const sceneWith = (count: number) => tagScenes({ ...TAG, allDates: allDates.slice(0, count) })[0];
  expect(sceneWith(5)).toMatchObject({ dates: allDates.slice(0, 3).map((start) => ({ start })), datesLeft: 2 });
  expect(sceneWith(3)).toMatchObject({ dates: allDates.slice(0, 3).map((start) => ({ start })), datesLeft: 0 });
  expect(sceneWith(3)?.over).toBeDefined();
  expect(sceneWith(1)?.over).toBeUndefined();
});

test("이름표의 스티커는 드는 날의 수만큼이고 모두 무대 안", () => {
  for (const count of [1, 12, 28, 60, 140]) {
    const props = pictureOf({ kind: "tag", prop: "mugs", sheep: undefined, count }).filter((sticker) => "prop" in sticker);
    expect(props).toHaveLength(count);
    expect(props.every(({ x, y, width }) => x >= 0 && y >= 0 && x + width <= 100.1 && y + width <= 100.1)).toBe(true);
  }
});

test("본 첫머리는 리포트마다 따로 적음", async () => {
  const toss = createFakeToss({ scenario: () => "success" });
  await markStorySeen(toss, "A");
  await markStorySeen(toss, "A");
  await markStorySeen(toss, "B");
  expect(await Promise.all(["A", "B", "C"].map((number) => hasSeenStory(toss, number)))).toEqual([true, true, false]);
});

test("기기 저장소가 고장 나면 본문부터", async () => {
  const broken = () => Promise.reject(new Error("저장소 고장"));
  const toss: TossPort = { ...createFakeToss({ scenario: () => "success" }), storage: { get: broken, set: broken, remove: broken } };
  expect(await hasSeenStory(toss, "A")).toBe(true);
  await expect(markStorySeen(toss, "A")).resolves.toBeUndefined();
});

const frames = (count: number, gap: number) => Array.from({ length: count }, () => gap);
test.each([
  ["초당 60장", frames(70, 16.7), "smooth"],
  ["배터리를 아끼느라 초당 30장", frames(40, 33.4), "smooth"],
  ["켠 뒤 3초 끊기다 매끄러워짐", [...frames(6, 500), ...frames(70, 16.7)], "smooth"],
  ["넉 장에 한 번꼴로 길게 끊김이 4초 이어짐", Array.from({ length: 40 }, () => [33, 33, 33, 100]).flat(), "slow"],
  ["한 장이 2초씩 걸림", frames(4, 2000), "slow"],
  ["아직 3초만 잼", frames(30, 100), "unsure"],
])("기기의 빠르기: %s", (_name, gaps, pace) => {
  expect(paceOf(gaps)).toBe(pace);
});

test("마지막 장면에 가장 힘낼 달과 조심할 달을 크게 적고, 없는 달은 뺌", () => {
  const monthsOf = (report: NewYearReport) => scenes(report).at(-1)?.months?.map(({ name }) => name);
  expect(monthsOf(withOneGoodMonth())).toEqual(["12월", "4월, 7월"]);
  expect(monthsOf(REPORTS.similar)).toEqual(["2월, 11월 ~ 12월", "4월, 7월"]);
  expect(monthsOf(REPORTS.noGoodLeft)).toEqual(["11월 30일", "11월 ~ 2028년 1월"]);
  expect(monthsOf(REPORTS.nothingSpecial)).toEqual([]);
  expect(monthsOf(REPORTS.old)).toEqual([]);
});

test("하루씩 끊긴 긴 기간은 날짜 하나와 빠진 날, 소품도 하나", () => {
  const [first] = REPORT.tags ?? [];
  if (first === undefined) throw new Error("견본에 이름표가 없음");
  const broken = { ...first, dates: [], count: { value: 59, unit: "day" as const }, allPeriods: [{ start: "2027-03-05", end: "2027-05-02" }, { start: "2027-05-04", end: "2027-07-01" }] };
  const scene = scenes(withTags(broken)).find(({ key }) => key === `tag-${first.kind}`);
  expect(scene).toMatchObject({ dates: [{ start: "2027-03-05", end: "2027-07-01" }], except: t("toss-report.special.all.except.label", { dates: "5월 3일" }), picture: { count: undefined } });
  expect(scene).not.toHaveProperty("over");
});

test("특별한 날이 없거나 가장 좋은 날만 없으면 그 장면과 소품이 빠짐", () => {
  expect(kinds(REPORTS.nothingSpecial)).toEqual(["open", "theme", "rarity", "end"]);
  expect(scenes(REPORTS.nothingSpecial).at(-1)?.picture).toEqual({ kind: "end", props: [] });
  expect(kinds(REPORTS.noBest)).not.toContain("best");
  expect(scenes(REPORTS.noBest).at(-1)?.picture).toEqual({ kind: "end", props: [...tagProps, "talk", "suitcase"] });
});

test("가장 좋은 날이 2028년이면 첫머리의 제목도 2027년을 말하지 않음", () => {
  expect(scenes(REPORTS.bestIn2028).find(({ key }) => key === "best")).toMatchObject({ over: t("toss-report.special.best.next.title"), title: { start: "2028-01-13", end: "2028-01-13" } });
});

test("이름표와 약속의 날마다 양의 자세가 겹치지 않음", () => {
  const poses = scenes(REPORT).flatMap(({ picture }) => (picture.kind === "tag" ? [picture.sheep] : []));
  expect(poses).toHaveLength(5);
  expect(new Set(poses).size).toBe(5);
});

test.each(Object.entries(REPORTS))("첫머리에 본문의 특별한 날이 모두 있음: %s", (_kind, report) => {
  const inBody = whensOf(report, knownTags(report.tags), madeOn(report)).map(({ key }) => key);
  const inStory = scenes(report).map(({ key }) => key);
  expect(inBody.filter((key) => !inStory.includes(key))).toEqual([]);
});

test("어림한 값이라는 한마디는 비율이 처음 나오는 이름표와 비율 장면에서만", () => {
  const withEstimate = (report: NewYearReport) => scenes(report).filter(({ estimate }) => estimate !== undefined);
  for (const report of Object.values(REPORTS)) {
    const firstRare = scenes(report).find(({ rare }) => rare !== undefined);
    const last = scenes(report).find(({ key }) => key === "rarity");
    expect(withEstimate(report)).toEqual([firstRare, last].filter((scene) => scene !== undefined));
  }
  const [first, second, third] = REPORT.tags ?? [];
  if (first === undefined || second === undefined || third === undefined) throw new Error("견본의 이름표가 셋보다 적음");
  const common = { ...first, rarity: { oneIn: 2 } };
  const rare = [second, third].map((tag) => ({ ...tag, rarity: { oneIn: 20 } }));
  expect(tagScenes(common, ...rare).map(({ rare: ratio, estimate }) => [ratio !== undefined, estimate !== undefined])).toEqual([[false, false], [true, true], [true, false]]);
});
