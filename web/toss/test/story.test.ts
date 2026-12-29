import me from "@examples/new-year-report-me.json";
import { expect, test } from "vitest";
import type { NewYearReport } from "../src/report/types.ts";
import { scenesOf } from "../src/story/scenes.ts";
import { hasSeenStory, markStorySeen } from "../src/story/seen.ts";
import { createFakeToss } from "../src/toss/fake.ts";
import type { TossPort } from "../src/toss/port.ts";

const REPORT = me.newYear as NewYearReport;
const WITHOUT_RARITY = { ...REPORT };
Reflect.deleteProperty(WITHOUT_RARITY, "rarity");
const kinds = (report: NewYearReport) => scenesOf("하늘", report).map(({ kind }) => kind);

test("값이 없는 장면은 자리째 빠지고, 시작과 제목과 끝은 늘 있음", () => {
  expect(kinds(REPORT)).toEqual(["open", "theme", "trip", "best", "rarity", "end"]);
  expect(kinds({ ...WITHOUT_RARITY, specialDays: {} })).toEqual(["open", "theme", "end"]);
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
