// 결과 분포 앞뒤 비교(AQ6 E3, AQ6-CR3). 점수표를 바꾸기 전에 `--out`으로 앞 값을 저장하고, 바꾼 뒤 `--before`로 그 파일과 견준 표를 냅니다.
// 실행: pnpm --filter social distribution <테스트 id> [--out 앞.json] [--before 앞.json] [--from-source]
// `--before`를 주면 표 뒤에 기준(AQ6-CR3) 판정 줄을 냅니다.
// `--from-source`(신년 목표만): web 점수표 대신 writing 원고 yaml의 선택지 `map`으로 잽니다. writing이 map을 고치며 바로 재 볼 때 씁니다.
// 신년 목표는 보정값이 없어(결과 분포는 맞출 대상이 아님, 도달만 고정) 측정만, 신년 취미는 보정(`calibrate`) 뒤 측정합니다.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import type { GoalModel } from "@myungli/quiz";
import { WRITING_SOCIAL_SOURCE_DIR } from "../src/config/paths.ts";
import { asArray, asObject, asString, type Json } from "../src/data/read.ts";
import { checkCriteria, compareTable, goalDistribution, hobbyDistribution, type Distribution } from "../src/tests/distribution.ts";
import { loadNewYearHobby } from "../src/tests/new-year-hobby/load.ts";
import { hobbyModel, isHobbyTestId } from "../src/tests/new-year-hobby/variants.ts";
import { loadNewYearResolution } from "../src/tests/new-year-resolution/load.ts";
import { TARGETS, WAYS } from "../src/tests/new-year-resolution/mapping.ts";
import { parseScore } from "../src/tests/new-year-resolution/score-text.ts";
import { isResolutionTestId, resolutionModel } from "../src/tests/new-year-resolution/variants.ts";

const RUNS = 200_000;
/** 도달 시험(20261208)과 보정(1), 취미 시뮬레이션 시험(20261130)과 다른 seed. */
const SEED = 20_261_211;

const [testId = "", ...rest] = process.argv.slice(2);
const option = (name: string): string | undefined => {
  const index = rest.indexOf(name);
  return index === -1 ? undefined : rest[index + 1];
};
const fromSource = rest.includes("--from-source");

/** writing 원고 yaml의 선택지 `map`("일 2, 갓생 1")으로 만든 문항 점수. 대상, 방식, 가점은 web 모델 그대로입니다. */
function sourceQuestions(id: string): GoalModel["questions"] {
  const source = asObject(parse(readFileSync(join(WRITING_SOCIAL_SOURCE_DIR, `${id}.ko.yaml`), "utf8")) as Json, "yaml");
  return asArray(source.questions, "questions").map((question, index) =>
    asArray(asObject(question, `questions[${index}]`).options, `questions[${index}].options`).map((option, optionIndex) =>
      parseScore(asString(asObject(option, `questions[${index}].options[${optionIndex}]`).map, `questions[${index}].options[${optionIndex}].map`)),
    ),
  );
}

function measure(): { readonly distribution: Distribution; readonly names: ReadonlyMap<string, string> } {
  if (isResolutionTestId(testId)) {
    const ids = TARGETS.flatMap((target) => WAYS.map((way) => `${target}-${way}`));
    const names = new Map(loadNewYearResolution(testId).results.map((result) => [result.id, result.name]));
    const model = resolutionModel(testId);
    const measured = fromSource ? { ...model, questions: sourceQuestions(testId) } : model;
    return { distribution: goalDistribution(testId, measured, ids, RUNS, SEED), names };
  }
  if (isHobbyTestId(testId)) {
    if (fromSource) throw new Error("--from-source는 신년 목표만 받습니다(신년 취미는 보정 뒤 web 점수표로 잼)");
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
if (beforePath !== undefined) {
  const { pass, lines } = checkCriteria(before, distribution);
  console.log(["", `기준(AQ6-CR3): ${pass ? "모두 통과" : "미달 있음"}`, ...lines.map((text) => `* ${text}`)].join("\n"));
}
