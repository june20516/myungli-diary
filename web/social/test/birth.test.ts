import { describe, expect, test } from "vitest";
import { parseBirthText, parseTimeText, readBirth, type BirthFieldValues } from "../src/scripts/birth.ts";

const values = (overrides: Partial<BirthFieldValues>): BirthFieldValues => ({ date: "", calendar: "solar", isLeapMonth: false, time: "", timeUnknown: false, ...overrides });

describe("parseBirthText", () => {
  test.each([
    ["1998.03.15", { year: 1998, month: 3, day: 15 }],
    ["1998.3.5", { year: 1998, month: 3, day: 5 }],
    ["1998. 3. 15.", { year: 1998, month: 3, day: 15 }],
    ["1998-03-15", { year: 1998, month: 3, day: 15 }],
    ["1998/3/15", { year: 1998, month: 3, day: 15 }],
    ["19980315", { year: 1998, month: 3, day: 15 }],
    [" 1998.03.15 ", { year: 1998, month: 3, day: 15 }],
  ])("%s", (text, expected) => {
    expect(parseBirthText(text)).toEqual(expected);
  });

  test.each(["98.03.15", "1998.03", "1998년 3월 15일", "abcd.ef.gh", "1998.003.15"])("%s는 꼴이 아님", (text) => {
    expect(parseBirthText(text)).toBeNull();
  });
});

describe("parseTimeText", () => {
  test("빈 값은 모름, 꼴이 다르면 INVALID", () => {
    expect(parseTimeText("")).toBeNull();
    expect(parseTimeText("14:30")).toEqual({ hour: 14, minute: 30 });
    expect(parseTimeText("1430")).toBe("INVALID");
  });
});

describe("readBirth", () => {
  test("빈 날짜는 건너뛰기", () => {
    expect(readBirth(values({}))).toEqual({ kind: "empty" });
    expect(readBirth(values({ date: "  ", time: "10:00" }))).toEqual({ kind: "empty" });
  });

  test("양력과 시각", () => {
    const reading = readBirth(values({ date: "1998.05.04", time: "20:06" }));
    expect(reading.kind).toBe("ok");
    if (reading.kind === "ok") expect(reading.chart.hour).not.toBeNull();
  });

  test("모름이면 시각을 무시", () => {
    const reading = readBirth(values({ date: "1998.05.04", time: "20:06", timeUnknown: true }));
    expect(reading.kind === "ok" && reading.chart.hour).toBeNull();
  });

  test("없는 날짜, 범위 밖, 없는 음력 날짜는 칸 오류", () => {
    expect(readBirth(values({ date: "1998.02.30" }))).toEqual({ kind: "invalid", error: "INVALID_DATE", field: "date" });
    expect(readBirth(values({ date: "1900.01.01" }))).toEqual({ kind: "invalid", error: "OUT_OF_RANGE", field: "date" });
    expect(readBirth(values({ date: "2024.01.30", calendar: "lunar" }))).toEqual({ kind: "invalid", error: "NO_SUCH_LUNAR_DATE", field: "date" });
    expect(readBirth(values({ date: "1998.13.01" }))).toEqual({ kind: "invalid", error: "INVALID_DATE", field: "date" });
    expect(readBirth(values({ date: "abc" }))).toEqual({ kind: "invalid", error: "INVALID_DATE", field: "date" });
  });

  test("양력에서는 윤달 표시를 무시", () => {
    const reading = readBirth(values({ date: "1998.05.04", isLeapMonth: true }));
    expect(reading.kind === "ok" && reading.input.isLeapMonth).toBe(false);
  });
});
