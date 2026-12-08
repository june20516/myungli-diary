import { describe, expect, test } from "vitest";
import { mulberry32, simulate } from "../src/index.ts";
import { MODEL } from "./model.ts";

describe("mulberry32", () => {
  test("seed가 같으면 같은 값, [0, 1)", () => {
    const a = mulberry32(1);
    const b = mulberry32(1);
    const values = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(values);
    for (const value of values) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
    expect(values[0]).toBeCloseTo(0.6270739405881613, 15);
  });
});

describe("simulate", () => {
  test("같은 seed면 같은 결과, 횟수 합이 runs", () => {
    const first = simulate(MODEL, 2000, 7, true);
    const second = simulate(MODEL, 2000, 7, true);
    expect([...first.counts]).toEqual([...second.counts]);
    expect(first.changedRate).toBe(second.changedRate);
    expect([...first.counts.values()].reduce((sum, count) => sum + count, 0)).toBe(2000);
  });

  test("사주 없음은 바뀜 0, 덤 없음", () => {
    const result = simulate(MODEL, 500, 3, false);
    expect(result.changedRate).toBe(0);
    expect(result.bonusCounts.size).toBe(0);
  });
});
