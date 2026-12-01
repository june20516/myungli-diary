import { describe, expect, test } from "vitest";
import { computeChart, pillarText, weakestElement, type BirthInput } from "../src/index.ts";

const solar = (year: number, month: number, day: number, time: BirthInput["time"] = null): BirthInput => ({
  calendar: "solar",
  year,
  month,
  day,
  isLeapMonth: false,
  time,
});

describe("입력 오류", () => {
  test.each([
    ["없는 양력 날짜", solar(1998, 2, 29), "INVALID_DATE"],
    ["13월", solar(1998, 13, 1), "INVALID_DATE"],
    ["소수 날짜", solar(1998, 3, 1.5), "INVALID_DATE"],
    ["24시", solar(1998, 3, 1, { hour: 24, minute: 0 }), "INVALID_DATE"],
    ["60분", solar(1998, 3, 1, { hour: 1, minute: 60 }), "INVALID_DATE"],
    ["범위 앞", solar(1911, 12, 31), "OUT_OF_RANGE"],
    ["범위 뒤", solar(2051, 1, 1), "OUT_OF_RANGE"],
    ["그해에 없는 윤달", { ...solar(1990, 2, 1), calendar: "lunar", isLeapMonth: true }, "NO_SUCH_LUNAR_DATE"],
    ["29일까지인 음력 달의 30일", { ...solar(2024, 1, 30), calendar: "lunar" }, "NO_SUCH_LUNAR_DATE"],
    ["음력 31일", { ...solar(2024, 1, 31), calendar: "lunar" }, "INVALID_DATE"],
    ["양력 2051년으로 넘어가는 음력 2050년 끝", { ...solar(2050, 12, 29), calendar: "lunar" }, "OUT_OF_RANGE"],
  ] as const)("%s", (_name, input, error) => {
    expect(computeChart(input)).toEqual({ ok: false, error });
  });

  test("범위 끝 날짜는 받음", () => {
    expect(computeChart(solar(1912, 1, 1)).ok).toBe(true);
    expect(computeChart(solar(2050, 12, 31, { hour: 23, minute: 59 })).ok).toBe(true);
  });
});

describe("계산", () => {
  test("시각 모름은 시주 없음, 오행 합 8", () => {
    const result = computeChart(solar(1998, 5, 4));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.chart.hour).toBeNull();
    const total = Object.values(result.chart.elements).reduce((sum, weight) => sum + weight, 0);
    expect(total).toBeCloseTo(8, 6);
  });

  test("시각을 알면 오행 합 10.5", () => {
    const result = computeChart(solar(1998, 5, 4, { hour: 20, minute: 6 }));
    if (!result.ok) throw new Error(result.error);
    expect(pillarText(result.chart.day)).toBe("辛亥");
    const total = Object.values(result.chart.elements).reduce((sum, weight) => sum + weight, 0);
    expect(total).toBeCloseTo(10.5, 6);
  });
});

describe("가장 적은 오행", () => {
  test("하나가 0", () => {
    expect(weakestElement({ wood: 2, fire: 0, earth: 3, metal: 1, water: 1 })).toBe("fire");
  });
  test("동률이면 목, 화, 토, 금, 수 순서", () => {
    expect(weakestElement({ wood: 2, fire: 1, earth: 3, metal: 1, water: 1 })).toBe("fire");
    expect(weakestElement({ wood: 0, fire: 0, earth: 0, metal: 0, water: 0 })).toBe("wood");
    expect(weakestElement({ wood: 3, fire: 3, earth: 2.5, metal: 2.5, water: 2.5 })).toBe("earth");
  });
});
