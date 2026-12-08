// 브라우저 판정 연결: 생년월일이 있으면 일간의 올해(정미년) 운 대상 둘을, 없으면 null을 판정에 넘깁니다.
import type { Chart } from "@myungli/saju";
import { judgeGoal, type GoalJudgement } from "@myungli/self-test";
import { yearLuck } from "./luck.ts";
import { MODEL } from "./model.ts";

export function judgeResolution(answers: readonly number[], chart: Chart | null): GoalJudgement {
  return judgeGoal(MODEL, answers, chart === null ? null : yearLuck(chart.dayStem).targets);
}
