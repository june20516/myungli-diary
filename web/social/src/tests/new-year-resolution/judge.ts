// 브라우저 판정 연결: 생년월일이 있으면 일간의 올해(정미년) 운 대상 둘을, 없으면 null을 판정에 넘깁니다.
import type { Chart } from "@myungli/saju";
import { judgeGoal, type GoalJudgement, type GoalModel } from "@myungli/quiz";
import { yearLuck } from "./luck.ts";
import { MODEL } from "./model.ts";

/** model은 변형의 점수표(variants.ts `resolutionModel`). 기본은 v1. */
export function judgeResolution(answers: readonly number[], chart: Chart | null, model: GoalModel = MODEL): GoalJudgement {
  return judgeGoal(model, answers, chart === null ? null : yearLuck(chart.dayStem).targets);
}
