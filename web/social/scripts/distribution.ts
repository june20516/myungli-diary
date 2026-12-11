// 결과 분포 앞뒤 비교(AQ6 E3). 점수표를 바꾸기 전에 `--out`으로 앞 값을 저장하고, 바꾼 뒤 `--before`로 그 파일과 견준 표를 냅니다.
// 실행: pnpm --filter social distribution <테스트 id> [--out 앞.json] [--before 앞.json]
// 신년 목표는 보정값이 없어(결과 분포는 맞출 대상이 아님, 도달만 고정) 측정만, 신년 취미는 보정(`calibrate`) 뒤 측정합니다.
import { readFileSync, writeFileSync } from "node:fs";
import { compareTable, goalDistribution, hobbyDistribution, type Distribution } from "../src/tests/distribution.ts";
import { loadNewYearHobby } from "../src/tests/new-year-hobby/load.ts";
import { hobbyModel, isHobbyTestId } from "../src/tests/new-year-hobby/variants.ts";
import { loadNewYearResolution } from "../src/tests/new-year-resolution/load.ts";
import { TARGETS, WAYS } from "../src/tests/new-year-resolution/mapping.ts";
import { isResolutionTestId, resolutionModel } from "../src/tests/new-year-resolution/variants.ts";

const RUNS = 200_000;
/** 도달 시험(20261208)과 보정(1), 취미 시뮬레이션 시험(20261130)과 다른 seed. */
const SEED = 20_261_211;

const [testId = "", ...rest] = process.argv.slice(2);
const option = (name: string): string | undefined => {
  const index = rest.indexOf(name);
  return index === -1 ? undefined : rest[index + 1];
};

function measure(): { readonly distribution: Distribution; readonly names: ReadonlyMap<string, string> } {
  if (isResolutionTestId(testId)) {
    const ids = TARGETS.flatMap((target) => WAYS.map((way) => `${target}-${way}`));
    const names = new Map(loadNewYearResolution(testId).results.map((result) => [result.id, result.name]));
    return { distribution: goalDistribution(testId, resolutionModel(testId), ids, RUNS, SEED), names };
  }
  if (isHobbyTestId(testId)) {
    const names = new Map(loadNewYearHobby(testId).results.map((result) => [result.id, result.name]));
    return { distribution: hobbyDistribution(testId, hobbyModel(testId), RUNS, SEED), names };
  }
  throw new Error(`테스트 id가 아님: ${testId}`);
}

const { distribution, names } = measure();
const out = option("--out");
if (out !== undefined) writeFileSync(out, `${JSON.stringify(distribution, null, 2)}\n`);
const beforePath = option("--before");
const before = beforePath === undefined ? distribution : (JSON.parse(readFileSync(beforePath, "utf8")) as Distribution);
console.log(compareTable(before, distribution, names));
