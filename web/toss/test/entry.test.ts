import { expect, test } from "vitest";
import { EMPTY_ENTRY, digits, fromPerson, toForm, type BirthEntry } from "../src/birth/entry.ts";
import { validateBirth } from "../src/birth/validate.ts";
import { dateText, dayText, timeText } from "../src/copy/format.ts";
import { rejectionErrors } from "../src/screens/birth-errors.ts";

const TODAY = { year: 2026, month: 12, day: 29 };
const ENTRY: BirthEntry = { name: "가람", calendar: "lunar", date: "19900515", isLeapMonth: true, time: "0620", timeUnknown: false, gender: "female", city: { id: "5128581", timezone: "America/New_York", label: "미국 뉴욕" } };

test("숫자만 정한 길이까지 받음", () => {
  expect(digits("1990.05.15 금", 8)).toBe("19900515");
  expect(digits("06:200", 4)).toBe("0620");
});

test("저장한 사주로 입력을 그대로 되살림(한국 밖 도시까지)", () => {
  const result = validateBirth(toForm(ENTRY), TODAY);
  if (!result.ok) throw new Error(result.problems.join());
  expect(fromPerson({ ...result.person, placeLabel: "미국 뉴욕" })).toEqual(ENTRY);
});

test("양력으로 바꾸면 윤달을 보내지 않고, 덜 넣은 숫자는 빈 값", () => {
  expect(toForm({ ...ENTRY, calendar: "solar" })).toMatchObject({ isLeapMonth: false });
  expect(toForm({ ...EMPTY_ENTRY, date: "1990", time: "06" })).toMatchObject({ year: null, month: null, day: null, time: null });
});

test("날짜와 시각을 읽는 말로", () => {
  expect(dateText({ calendar: "lunar", date: { year: 1990, month: 5, day: 15 }, isLeapMonth: true })).toBe("음력 윤달 1990년 5월 15일");
  expect(["00:00", "06:20", "12:00", "14:05"].map(timeText)).toEqual(["오전 12시", "오전 6시 20분", "오후 12시", "오후 2시 5분"]);
  expect(dayText("2026-12-29T15:00:00Z")).toBe("2026년 12월 30일");
});

test("server가 받지 않은 까닭을 칸의 오류로", () => {
  expect(rejectionErrors("birth.invalid", "lunar")).toEqual({ date: "toss-birth.lunar-invalid.error" });
  expect(rejectionErrors("birth.too_young", "lunar")).toEqual({ date: "toss-birth.date-too-young.error" });
  expect(rejectionErrors("name.emoji", "solar")).toEqual({ name: "toss-birth.name-char.error" });
  expect(rejectionErrors("새로 생긴 코드", "solar")).toBeNull();
});
