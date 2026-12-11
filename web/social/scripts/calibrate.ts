// 신년 취미 보정값을 다시 맞춰 변형의 보정값 파일(v1 calibration.ts, v2 calibration-v2.ts)에 씁니다.
// 실행: pnpm --filter social calibrate [테스트 id, 기본 new-year-hobby]. 시뮬레이션 테스트(seed 20261130)와 다른 seed로 맞춰 과적합을 피합니다.
import { writeFileSync } from "node:fs";
import { calibrate, simulate } from "@myungli/quiz";
import { SAJU_BONUS as SAJU_BONUS_V1 } from "../src/tests/new-year-hobby/calibration.ts";
import { SAJU_BONUS as SAJU_BONUS_V2 } from "../src/tests/new-year-hobby/calibration-v2.ts";
import { TEST_ID } from "../src/tests/new-year-hobby/client-data.ts";
import { hobbyModel, isHobbyTestId, TEST_ID_V2 } from "../src/tests/new-year-hobby/variants.ts";

const testId = process.argv[2] ?? TEST_ID;
if (!isHobbyTestId(testId)) throw new Error(`신년 취미 테스트 id가 아님: ${testId}`);
const isV2 = testId === TEST_ID_V2;
const MODEL = hobbyModel(testId);
const SAJU_BONUS = isV2 ? SAJU_BONUS_V2 : SAJU_BONUS_V1;
const OUT = new URL(`../src/tests/new-year-hobby/${isV2 ? "calibration-v2.ts" : "calibration.ts"}`, import.meta.url);

const calibration = calibrate({ ...MODEL, calibration: { groupBias: {}, resultBias: {} } }, { runs: 40_000, seed: 1, sweeps: 8 });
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

const body = `export const CALIBRATION: Calibration = {
  groupBias: {
${entries(calibration.groupBias)}
  },
  resultBias: {
${entries(calibration.resultBias)}
  },
};
`;

const header = isV2
  ? `// v2 보정값과 사주 가점. \`pnpm --filter social calibrate ${TEST_ID_V2}\`가 무작위 응답 시뮬레이션으로 다시 씁니다(메모 2절 4, 5).
// 가점은 문항이 줄어 사주가 결과를 바꾸는 비율이 30~40%를 넘지 않게 v1보다 낮춥니다(AQ1-WB4).`
  : "// 보정값과 사주 가점. `pnpm --filter social calibrate`가 무작위 응답 시뮬레이션으로 다시 씁니다(메모 2절 4, 5).";

writeFileSync(
  OUT,
  `${header}
import type { Calibration } from "@myungli/quiz";

export const SAJU_BONUS = { group: ${SAJU_BONUS.group}, result: ${SAJU_BONUS.result} } as const;

${body}`,
);
console.log(`${OUT.pathname}를 썼습니다.`);
