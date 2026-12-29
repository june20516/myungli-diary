import { expect, test } from "vitest";
import { isTooYoung, koreanToday } from "../src/birth/age.ts";
import { validateBirth, type BirthForm } from "../src/birth/validate.ts";

const TODAY = { year: 2026, month: 12, day: 29 };
const FORM: BirthForm = { name: "가람", calendar: "solar", year: 1990, month: 5, day: 15, isLeapMonth: false, time: "14:30", timeUnknown: false, gender: "female", city: null };
const problems = (change: Partial<BirthForm>) => {
  const result = validateBirth({ ...FORM, ...change }, TODAY);
  return result.ok ? [] : result.problems;
};

test("server의 Birth 모양으로 바꿈", () => {
  expect(validateBirth({ ...FORM, name: "  가람 " }, TODAY)).toEqual({
    ok: true,
    person: { name: "가람", birth: { calendar: "solar", date: { year: 1990, month: 5, day: 15 }, isLeapMonth: false, time: { status: "known", value: "14:30" }, gender: "female", timezone: "Asia/Seoul", place: { status: "not_asked" } } },
  });
});

test("시간 모름과 도시", () => {
  const result = validateBirth({ ...FORM, time: "14:30", timeUnknown: true, city: { id: "tokyo", timezone: "Asia/Tokyo" } }, TODAY);
  expect(result).toMatchObject({ person: { birth: { time: { status: "unknown" }, timezone: "Asia/Tokyo", place: { status: "city", cityId: "tokyo" } } } });
});

test.each([
  ["있는 날", { year: 2000, month: 2, day: 29 }, []],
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
  ["음력 1900년 1월 초하루는 양력 1월 31일", { calendar: "lunar", year: 1900, month: 1, day: 1 }, []],
  ["오늘 만 14세", { year: 2012, month: 12, day: 29 }, []],
  ["내일 만 14세", { year: 2012, month: 12, day: 30 }, ["date-too-young"]],
  ["음력의 나이는 server가 판정", { calendar: "lunar", year: 2020 }, []],
  ["마지막 다음 날", { year: 2100, month: 1, day: 1 }, ["date-out-of-range"]],
  ["24시", { time: "24:00" }, ["time-invalid"]],
  ["자정", { time: "00:00" }, []],
  ["시간을 넣지 않음", { time: null }, ["time-invalid"]],
  ["빈칸만 있는 이름", { name: "   " }, ["name-empty"]],
  ["10자", { name: "가나다라마바사아자차" }, []],
  ["11자", { name: "가나다라마바사아자차카" }, ["name-too-long"]],
  ["님은 떼고 셈", { name: "가나다라마바사아자차 님" }, []],
  ["님만 있음", { name: "님" }, ["name-empty"]],
  ["이모지", { name: "가람😀" }, ["name-invalid-char"]],
  ["괄호", { name: "가람(나)" }, ["name-invalid-char"]],
  ["제어 문자", { name: "가\u0007람" }, ["name-invalid-char"]],
  ["숫자는 받음", { name: "가람2" }, []],
  ["여러 문제를 한 번에", { name: "", gender: null, day: 40 }, ["name-empty", "date-invalid", "gender-missing"]],
] as const)("%s", (_name, change, expected) => {
  expect(problems(change)).toEqual(expected);
});

test("오늘은 한국 시각으로 봄", () => {
  expect(koreanToday(new Date("2026-12-28T14:59:59Z"))).toEqual({ year: 2026, month: 12, day: 28 });
  expect(koreanToday(new Date("2026-12-28T15:00:00Z"))).toEqual({ year: 2026, month: 12, day: 29 });
});

test("2월 29일에 태어난 사람은 평년 3월 1일에 한 살을 먹음", () => {
  const born = { year: 2012, month: 2, day: 29 };
  expect(isTooYoung(born, { year: 2026, month: 2, day: 28 })).toBe(true);
  expect(isTooYoung(born, { year: 2026, month: 3, day: 1 })).toBe(false);
});
