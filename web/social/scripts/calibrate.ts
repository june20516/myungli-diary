// 신년 취미 보정값을 다시 맞춰 src/tests/new-year-hobby/calibration.ts에 씁니다.
// 실행: pnpm --filter social calibrate. 시뮬레이션 테스트(seed 20261130)와 다른 seed로 맞춰 과적합을 피합니다.
import { writeFileSync } from "node:fs";
import { calibrate, simulate } from "@myungli/self-test";
import { SAJU_BONUS } from "../src/tests/new-year-hobby/calibration.ts";
import { MODEL } from "../src/tests/new-year-hobby/model.ts";

const OUT = new URL("../src/tests/new-year-hobby/calibration.ts", import.meta.url);

const calibration = calibrate({ ...MODEL, calibration: { groupBias: {}, resultBias: {} } }, { runs: 40_000, seed: 1, sweeps: 4 });
const model = { ...MODEL, calibration };

for (const withSaju of [false, true]) {
  const result = simulate(model, 200_000, 20_261_130, withSaju);
  const shares = [...result.counts.values()].map((count) => (count / 200_000) * 100);
  const groupShares = MODEL.groups.map((group) =>
    MODEL.results.filter((entry) => entry.group === group).reduce((sum, entry) => sum + (result.counts.get(entry.id) ?? 0), 0) / 2000,
  );
  console.log(withSaju ? "사주 있음" : "사주 없음", {
    groupMin: Math.min(...groupShares).toFixed(2),
    groupMax: Math.max(...groupShares).toFixed(2),
    resultMin: Math.min(...shares).toFixed(2),
    resultMax: Math.max(...shares).toFixed(2),
    changedRate: (result.changedRate * 100).toFixed(1),
    lackingHitRate: (result.lackingHitRate * 100).toFixed(1),
    bonusKinds: result.bonusCounts.size,
  });
}

const entries = (record: Readonly<Record<string, number>>): string =>
  Object.entries(record)
    .map(([key, value]) => `    ${JSON.stringify(key)}: ${value},`)
    .join("\n");

writeFileSync(
  OUT,
  `// 보정값과 사주 가점. \`pnpm --filter social calibrate\`가 무작위 응답 시뮬레이션으로 다시 씁니다(메모 2절 4, 5).
import type { Calibration } from "@myungli/self-test";

export const SAJU_BONUS = { group: ${SAJU_BONUS.group}, result: ${SAJU_BONUS.result} } as const;

export const CALIBRATION: Calibration = {
  groupBias: {
${entries(calibration.groupBias)}
  },
  resultBias: {
${entries(calibration.resultBias)}
  },
};
`,
);
console.log("calibration.ts를 썼습니다.");
