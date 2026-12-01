// 판정 모델. 브라우저 판정과 빌드 테스트가 같은 값을 씁니다.
import type { ScoringModel } from "@myungli/self-test";
import { CALIBRATION, SAJU_BONUS } from "./calibration.ts";
import { GAIN_WEIGHT, GROUPS, QUESTIONS, RESULTS } from "./mapping.ts";

export const MODEL: ScoringModel = {
  groups: GROUPS,
  questions: QUESTIONS,
  results: RESULTS,
  gainWeight: GAIN_WEIGHT,
  sajuBonus: SAJU_BONUS,
  calibration: CALIBRATION,
};
