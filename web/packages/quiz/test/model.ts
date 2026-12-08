// 손으로 셀 수 있는 작은 모델. 대분류 A(결과 둘), B(결과 셋).
import type { ResultProfile, ScoringModel } from "../src/index.ts";

const LOW = { together: 0, outdoor: 0, cost: 0, prep: 0 } as const;
const HIGH = { together: 1, outdoor: 1, cost: 1, prep: 1 } as const;

export const RESULTS: readonly ResultProfile[] = [
  { id: "a1", group: "A", axes: LOW, gain: "x", element: "wood" },
  { id: "a2", group: "A", axes: HIGH, gain: "y", element: "water" },
  { id: "b1", group: "B", axes: LOW, gain: "x", element: "fire" },
  { id: "b2", group: "B", axes: HIGH, gain: "y", element: "metal" },
  { id: "b3", group: "B", axes: LOW, gain: "x", element: "wood" },
];

export const MODEL: ScoringModel = {
  groups: ["A", "B"],
  questions: [
    {
      choices: [
        { groups: { A: 2 }, axes: { together: 0 }, gains: [] },
        { groups: { B: 2 }, axes: { together: 1 }, gains: [] },
      ],
    },
    {
      choices: [
        { groups: { A: 1 }, axes: {}, gains: ["x"] },
        { groups: { B: 1 }, axes: {}, gains: ["y"] },
      ],
    },
    {
      choices: [
        { groups: { A: 1 }, axes: {}, gains: [] },
        { groups: {}, axes: {}, gains: [] },
      ],
    },
  ],
  results: RESULTS,
  gainWeight: 1.5,
  sajuBonus: { group: 2, result: 0.8 },
  calibration: { groupBias: {}, resultBias: {} },
};
