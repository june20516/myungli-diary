import { expect, test } from "vitest";
import { validateBirth, type BirthForm } from "../src/birth/validate.ts";

const FORM: BirthForm = { name: "가람", calendar: "solar", year: 1990, month: 5, day: 15, isLeapMonth: false, time: "14:30", timeUnknown: false, gender: "female", city: null };
const problems = (change: Partial<BirthForm>) => {
  const result = validateBirth({ ...FORM, ...change });
  return result.ok ? [] : result.problems;
};

test("server의 Birth 모양으로 바꿈", () => {
  expect(validateBirth({ ...FORM, name: "  가람 " })).toEqual({
    ok: true,
    person: { name: "가람", birth: { calendar: "solar", date: "1990-05-15", isLeapMonth: false, time: { status: "known", value: "14:30" }, gender: "female", timezone: "Asia/Seoul", place: { status: "skipped" } } },
  });
});

test("시간 모름과 도시", () => {
  const result = validateBirth({ ...FORM, time: "14:30", timeUnknown: true, city: { id: "tokyo", timezone: "Asia/Tokyo" } });
  expect(result).toMatchObject({ person: { birth: { time: { status: "unknown" }, timezone: "Asia/Tokyo", place: { status: "city", cityId: "tokyo" } } } });
});

test.each([
  ["있는 날", { year: 2024, month: 2, day: 29 }, []],
  ["없는 날", { year: 2023, month: 2, day: 29 }, ["date-invalid"]],
  ["2월 30일", { month: 2, day: 30 }, ["date-invalid"]],
  ["13월", { month: 13 }, ["date-invalid"]],
  ["비어 있음", { day: null }, ["date-invalid"]],
  ["음력 2월 30일은 server가 판정", { calendar: "lunar", month: 2, day: 30 }, []],
  ["음력 31일", { calendar: "lunar", month: 1, day: 31 }, ["date-invalid"]],
  ["음력 윤달", { calendar: "lunar", isLeapMonth: true }, []],
  ["양력에 윤달", { isLeapMonth: true }, ["leap-month-on-solar"]],
  ["첫날", { year: 1900, month: 1, day: 31 }, []],
  ["첫날 하루 전", { year: 1900, month: 1, day: 30 }, ["date-out-of-range"]],
  ["마지막 날", { year: 2099, month: 12, day: 31 }, []],
  ["마지막 다음 날", { year: 2100, month: 1, day: 1 }, ["date-out-of-range"]],
  ["24시", { time: "24:00" }, ["time-invalid"]],
  ["자정", { time: "00:00" }, []],
  ["시간을 넣지 않음", { time: null }, ["time-invalid"]],
  ["빈칸만 있는 이름", { name: "   " }, ["name-empty"]],
  ["10자", { name: "가나다라마바사아자차" }, []],
  ["11자", { name: "가나다라마바사아자차카" }, ["name-too-long"]],
  ["이모지는 한 자", { name: "가나다라마바사아자😀" }, []],
  ["여러 문제를 한 번에", { name: "", gender: null, day: 40 }, ["name-empty", "date-invalid", "gender-missing"]],
] as const)("%s", (_name, change, expected) => {
  expect(problems(change)).toEqual(expected);
});
