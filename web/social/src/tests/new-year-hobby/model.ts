// 판정 모델. 브라우저 판정과 빌드 테스트가 같은 값을 씁니다.
import type { ScoringModel } from "@myungli/quiz";
import { CALIBRATION, SAJU_BONUS } from "./calibration.ts";
import { CALIBRATION as CALIBRATION_V2, SAJU_BONUS as SAJU_BONUS_V2 } from "./calibration-v2.ts";
import { GAIN_WEIGHT, GROUPS, QUESTIONS, RESULTS } from "./mapping.ts";
import { QUESTIONS_V2 } from "./mapping-v2.ts";

export const MODEL: ScoringModel = {
  groups: GROUPS,
  questions: QUESTIONS,
  results: RESULTS,
  gainWeight: GAIN_WEIGHT,
  sajuBonus: SAJU_BONUS,
  calibration: CALIBRATION,
};

/** v2(AQ1): 문항만 v1에서 골라 내고, 문항이 달라져 사주 가점과 보정값은 따로 맞춥니다(AQ1-WB4). 결과는 v1과 같습니다. */
export const MODEL_V2: ScoringModel = { ...MODEL, questions: QUESTIONS_V2, sajuBonus: SAJU_BONUS_V2, calibration: CALIBRATION_V2 };
