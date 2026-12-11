// 결과 분포 측정(AQ6 E3): 비율과 고른 정도 셈, 같은 seed는 같은 값, 앞뒤 표 모양.
import { describe, expect, it } from "vitest";
import { checkCriteria, compareTable, distributionStats, goalDistribution, type Distribution } from "../src/tests/distribution.ts";
import { TARGETS, WAYS } from "../src/tests/new-year-resolution/mapping.ts";
import { MODEL_V2 } from "../src/tests/new-year-resolution/model.ts";

describe("분포 셈", () => {
  it("비율, 최소, 최대, 최대÷최소, 모표준편차", () => {
    const stats = distributionStats(["a", "b", "c", "d"], new Map([["a", 1], ["b", 2], ["c", 3], ["d", 4]]), 10);
    expect(stats.shares).toEqual({ a: 10, b: 20, c: 30, d: 40 });
    expect([stats.min, stats.max, stats.ratio]).toEqual([10, 40, 4]);
    expect(stats.stdev).toBeCloseTo(Math.sqrt(125), 10);
  });

  it("안 나온 결과가 있으면 0과 무한대 비", () => {
    const stats = distributionStats(["a", "b"], new Map([["a", 5]]), 5);
    expect(stats.shares).toEqual({ a: 100, b: 0 });
    expect(stats.ratio).toBe(Infinity);
  });
});

describe("신년 목표 v2 측정", () => {
  const ids = TARGETS.flatMap((target) => WAYS.map((way) => `${target}-${way}`));
  const measured = goalDistribution("new-year-resolution-v2", MODEL_V2, ids, 2_000, 7);

  it("같은 seed는 같은 값이고 비율 합은 100", () => {
    expect(goalDistribution("new-year-resolution-v2", MODEL_V2, ids, 2_000, 7)).toEqual(measured);
    for (const stats of [measured.noBirth, measured.birth]) expect(Object.values(stats.shares).reduce((sum, value) => sum + value, 0)).toBeCloseTo(100, 6);
  });

  it("앞뒤 표는 요약 두 줄과 결과마다 한 줄, JSON으로 저장한 앞 값(Infinity → null)도 읽음", () => {
    const stored = JSON.parse(JSON.stringify({ ...measured, noBirth: { ...measured.noBirth, ratio: Infinity } })) as typeof measured;
    const table = compareTable(stored, measured, new Map([["body-godsaeng", "하프 마라톤"]]));
    expect(table).toContain("| 생년월일 없음 | ");
    expect(table).toContain("| 생년월일 있음 | ");
    expect(table).toContain("| 하프 마라톤 (`body-godsaeng`) |");
    expect(table).toMatch(/\| ∞ → \d/);
    expect(table.split("\n").filter((line) => line.startsWith("| ") && line.includes("(`"))).toHaveLength(ids.length);
  });
});

describe("기준 판정(AQ6-CR3)", () => {
  const stats = (shares: Record<string, number>) => distributionStats(Object.keys(shares), new Map(Object.entries(shares)), 100);
  const dist = (shares: Record<string, number>): Distribution => ({ testId: "t", seed: 1, noBirth: stats(shares), birth: stats(shares) });
  const before = dist({ a: 20, b: 20, c: 30, d: 30 });

  it("같은 분포는 모두 통과", () => {
    const { pass, lines } = checkCriteria(before, before);
    expect(pass).toBe(true);
    expect(lines.every((line) => line.startsWith("통과"))).toBe(true);
  });

  it("최대÷최소가 1.1배를 넘거나 최소가 0.9% 아래거나 안 나온 결과가 있으면 미달", () => {
    const { pass, lines } = checkCriteria(before, dist({ a: 10, b: 30, c: 30, d: 30 }));
    expect(pass).toBe(false);
    expect(lines).toContainEqual(expect.stringMatching(/^미달 생년월일 없음 최대÷최소 3\.00/));
    const missing = checkCriteria(before, dist({ a: 0, b: 30, c: 40, d: 30 }));
    expect(missing.lines).toContainEqual(expect.stringMatching(/^미달 생년월일 없음 모든 결과 도달\(안 나옴: a\)/));
    expect(missing.lines).toContainEqual(expect.stringMatching(/^미달 생년월일 없음 최소 0\.00% ≥ 0\.9%/));
  });

  it("±35%를 넘는 결과는 다섯 개까지 허용하고 이름과 바뀐 정도를 적음", () => {
    const wide = dist(Object.fromEntries(Array.from({ length: 10 }, (_, index) => [`r${index}`, 10])));
    const sixMoved = dist(Object.fromEntries(Array.from({ length: 10 }, (_, index) => [`r${index}`, index < 6 ? 6 : 16])));
    const { lines } = checkCriteria(wide, sixMoved, { ratioFactor: 10, minShare: 0, perResultChange: 0.35, perResultExceptions: 5 });
    expect(lines).toContainEqual(expect.stringMatching(/^미달 생년월일 없음 ±35% 넘는 결과 10개 ≤ 5: r0 -40%/));
  });
});
