// 무작위 응답 분포(메모 2절 4, 5). 보정값은 seed 1로 맞추고(scripts/calibrate.ts), 여기서는 다른 seed로 확인합니다.
// 사주 없음은 대분류 원점수가 정수라 동점 순서로만 고를 수 있어, 한 대분류가 약 17%까지 갑니다(#1418 보고).
// 결과도 축 거리(L1)가 정확히 같아지는 짝이 있어(예: 여행과 서핑은 같이 0.5 이상, 비용 0.5 이하에서 늘 같음)
// 그 몫이 보정값으로 나뉘지 않고 한쪽으로 갑니다. 그래서 결과 위 끝은 R53 대응에서 낼 수 있는 값에 맞춥니다(#1445 보고).
// v2(AQ1-WB4)는 문항이 12개로 줄어 대분류 원점수 동점이 늘고 폭이 넓어집니다(사주 없음 약 12~19%). 결과 분포는 v1보다 고릅니다.
import { describe, expect, test } from "vitest";
import { simulate, type ScoringModel, type SimulationResult } from "@myungli/quiz";
import { MODEL, MODEL_V2 } from "../src/tests/new-year-hobby/model.ts";

const RUNS = 200_000;
const SEED = 20_261_130;

function groupShares(model: ScoringModel, result: SimulationResult): number[] {
  return model.groups.map((group) => model.results.filter((entry) => entry.group === group).reduce((sum, entry) => sum + (result.counts.get(entry.id) ?? 0), 0) / RUNS);
}
const percent = (share: number): number => Math.round(share * 1000) / 10;
const resultShares = (result: SimulationResult): number[] => [...result.counts.values()].map((count) => count / RUNS);

describe.each([
  { label: "v1 생년월일 없음", model: MODEL, withSaju: false, group: [0.125, 0.175], result: [0.01, 0.035] },
  { label: "v1 생년월일 있음", model: MODEL, withSaju: true, group: [0.133, 0.153], result: [0.015, 0.03] },
  { label: "v2 생년월일 없음", model: MODEL_V2, withSaju: false, group: [0.115, 0.195], result: [0.012, 0.032] },
  { label: "v2 생년월일 있음", model: MODEL_V2, withSaju: true, group: [0.115, 0.19], result: [0.012, 0.032] },
] as const)("$label", ({ model, withSaju, group, result }) => {
  const simulation = simulate(model, RUNS, SEED, withSaju);

  test("49개 모두 나옴", () => {
    expect([...simulation.counts.values()].filter((count) => count === 0)).toEqual([]);
  });

  test(`대분류 ${percent(group[0])}~${percent(group[1])}%`, () => {
    for (const share of groupShares(model, simulation)) {
      expect(share).toBeGreaterThanOrEqual(group[0]);
      expect(share).toBeLessThanOrEqual(group[1]);
    }
  });

  test(`결과 ${percent(result[0])}~${percent(result[1])}%`, () => {
    for (const share of resultShares(simulation)) {
      expect(share).toBeGreaterThanOrEqual(result[0]);
      expect(share).toBeLessThanOrEqual(result[1]);
    }
  });

  if (withSaju) {
    test("사주가 결과를 바꾸는 비율 30~40%", () => {
      expect(simulation.changedRate).toBeGreaterThanOrEqual(0.3);
      expect(simulation.changedRate).toBeLessThanOrEqual(0.4);
    });

    test("덤 취미로 49개 모두 나옴(메모 4절)", () => {
      expect(model.results.filter((entry) => !simulation.bonusCounts.has(entry.id)).map((entry) => entry.id)).toEqual([]);
    });
  }
});
