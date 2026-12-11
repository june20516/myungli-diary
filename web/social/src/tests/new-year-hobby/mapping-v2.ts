// 신년 취미 v2 점수표(AQ1-WB1과 같은 방식): v1 점수표(mapping.ts)에서 남길 문항과 선택지 번호만 고릅니다(고르기 규칙은 ../pick.ts).
// 문장은 writing v2 원고(`new-year-hobby-v2.ko.yaml`)이고, 테스트가 원고의 선택지 `map` 표시와 이 점수를 대조합니다.
import type { QuestionMapping } from "@myungli/quiz";
import { pickQuestions, type QuestionPick } from "../pick.ts";
import { QUESTIONS } from "./mapping.ts";

/**
 * 가지치기 후보 C(AQ1-WB4)를 하루 흐름 차례로 놓은 목록(AQ2-WR1). 11번(46자)은 문항 상한 45자(AQ1-R2)를 넘어 뺍니다.
 * 신년 취미 판정은 문항 차례와 상관없어 분포가 그대로입니다(AQ2-WB1). writing이 문장 기준으로 바꾸면 이 목록과 원고 `map`을 함께 고칩니다.
 */
export const V2_PICKS: readonly QuestionPick[] = [
  { question: 8, options: [1, 3] },
  { question: 13, options: [2, 5] },
  { question: 2, options: [1, 3, 4] },
  { question: 6, options: [1, 4, 5] },
  { question: 7, options: [1, 3] },
  { question: 4, options: [1, 3] },
  { question: 5, options: [2, 3, 6] },
  { question: 9, options: [1, 4] },
  { question: 10, options: [3, 5] },
  { question: 1, options: [1, 2, 3] },
  // AQ6-WR2: 막차 문항 3번 선택지를 v1 같은 문항 3번(전화 수다)으로
  { question: 3, options: [1, 2, 3] },
  { question: 12, options: [1, 3] },
];

export const QUESTIONS_V2: readonly QuestionMapping[] = pickQuestions(
  QUESTIONS.map((question) => question.choices),
  V2_PICKS,
).map((choices) => ({ choices }));
