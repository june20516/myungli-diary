// 신년 목표 v2 점수표(AQ1-WB1): v1 점수표(mapping.ts)에서 남길 문항과 선택지 번호만 고릅니다(고르기 규칙은 ../pick.ts).
// 문장은 writing v2 원고(`new-year-resolution-v2.ko.yaml`)이고, 테스트가 원고의 선택지 `map` 표시와 이 점수를 대조합니다.
import { pickQuestions, type QuestionPick } from "../pick.ts";
import { QUESTIONS } from "./mapping.ts";

/** 가지치기 후보 B(AQ1-WB2)에서 6번 선택지를 같은 점수로 바꾼 확정 목록(AQ1-WR1). writing이 문장 기준으로 바꾸면 이 목록과 원고 `map`을 함께 고칩니다. */
export const V2_PICKS: readonly QuestionPick[] = [
  { question: 1, options: [1, 3, 4, 5] },
  { question: 2, options: [1, 2, 4, 5] },
  { question: 4, options: [2, 3, 7] },
  { question: 6, options: [2, 6, 7] },
  { question: 7, options: [1, 3, 4, 5] },
  { question: 9, options: [1, 2, 4] },
  { question: 10, options: [1, 3, 4, 6] },
  { question: 13, options: [4, 6, 7, 8] },
  { question: 15, options: [1, 2, 4] },
  { question: 18, options: [1, 2] },
  { question: 19, options: [1, 2, 3, 4] },
  { question: 20, options: [1, 4, 7, 8] },
];

export const QUESTIONS_V2 = pickQuestions(QUESTIONS, V2_PICKS);
