// 신년 목표 도달(v1, v2): 무작위 답 2만 회로 49개 결과와 세 경우(일치, 답이 주, 운이 주)가 모두 나오는지, 같은 seed는 같은 결과인지 봅니다.
// 결과 분포는 맞출 대상이 아니라(메모 2절 판정 7) 도달만 고정합니다.
import { describe, expect, test } from "vitest";
import { STEMS } from "@myungli/saju";
import { judgeGoal, mulberry32, type GoalCase, type GoalModel } from "@myungli/quiz";
import { yearLuck } from "../src/tests/new-year-resolution/luck.ts";
import { TARGETS, WAYS } from "../src/tests/new-year-resolution/mapping.ts";
import { MODEL, MODEL_V2 } from "../src/tests/new-year-resolution/model.ts";

const RUNS = 20_000;
const SEED = 20_261_208;

interface Reach {
  readonly results: ReadonlyMap<string, number>;
  readonly cases: ReadonlyMap<GoalCase, number>;
}

/** 무작위 답 RUNS회. withBirth면 일간 10개를 고르게 돌려 올해 기운 대상을 넣습니다. */
function run(model: GoalModel, withBirth: boolean): Reach {
  const random = mulberry32(SEED);
  const results = new Map<string, number>();
  const cases = new Map<GoalCase, number>();
  for (let index = 0; index < RUNS; index += 1) {
    const answers = model.questions.map((question) => Math.floor(random() * question.length));
    const stem = STEMS[index % STEMS.length];
    if (stem === undefined) throw new Error("천간");
    const judgement = judgeGoal(model, answers, withBirth ? yearLuck(stem).targets : null);
    results.set(judgement.resultId, (results.get(judgement.resultId) ?? 0) + 1);
    cases.set(judgement.goalCase, (cases.get(judgement.goalCase) ?? 0) + 1);
  }
  return { results, cases };
}

const ALL_IDS = TARGETS.flatMap((target) => WAYS.map((way) => `${target}-${way}`));

describe.each([
  { label: "v1 생년월일 없음", model: MODEL, withBirth: false },
  { label: "v1 생년월일 있음", model: MODEL, withBirth: true },
  { label: "v2 생년월일 없음", model: MODEL_V2, withBirth: false },
  { label: "v2 생년월일 있음", model: MODEL_V2, withBirth: true },
])("$label", ({ model, withBirth }) => {
  const reach = run(model, withBirth);

  test("49개 결과가 모두 나옴", () => {
    expect(ALL_IDS.filter((id) => !reach.results.has(id))).toEqual([]);
    expect([...reach.results.keys()].filter((id) => !ALL_IDS.includes(id))).toEqual([]);
  });

  test(withBirth ? "일치, 답이 주, 운이 주 세 경우가 모두 나옴" : "경우는 none 하나", () => {
    expect([...reach.cases.keys()].sort()).toEqual(withBirth ? ["answer", "luck", "match"] : ["none"]);
  });

  test("같은 seed는 같은 결과", () => {
    expect(run(model, withBirth)).toEqual(reach);
  });
});
