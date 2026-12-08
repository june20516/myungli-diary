// 판정 모델. 브라우저 판정과 빌드 테스트가 같은 값을 씁니다.
import type { GoalModel } from "@myungli/self-test";
import { QUESTIONS, TARGETS, WAYS } from "./mapping.ts";

export const MODEL: GoalModel = {
  targets: TARGETS,
  ways: WAYS,
  questions: QUESTIONS,
  /** 운 대상 점수에 얹는 사주 가점(메모 2절 판정 5). */
  luckBonus: 0.1,
};
