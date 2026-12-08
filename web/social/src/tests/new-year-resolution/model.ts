// 판정 모델. 브라우저 판정과 빌드 테스트가 같은 값을 씁니다.
import type { GoalModel } from "@myungli/quiz";
import { QUESTIONS, TARGETS, WAYS } from "./mapping.ts";
import { QUESTIONS_V2 } from "./mapping-v2.ts";

export const MODEL: GoalModel = {
  targets: TARGETS,
  ways: WAYS,
  questions: QUESTIONS,
  /** 운 대상 점수에 얹는 사주 가점(메모 2절 판정 5). */
  luckBonus: 0.1,
};

/** v2(AQ1): v1에서 문항과 선택지만 줄였습니다. 대상, 방식, 가점은 v1과 같습니다. */
export const MODEL_V2: GoalModel = { ...MODEL, questions: QUESTIONS_V2 };
