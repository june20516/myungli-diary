// 신년 목표 v2 점수표(AQ1-WB1): v1 점수표(mapping.ts)에서 남길 문항과 선택지 번호만 고릅니다(고르기 규칙은 ../pick.ts).
// 문장은 writing v2 원고(`new-year-resolution-v2.ko.yaml`)이고, 테스트가 원고의 선택지 `map` 표시와 이 점수를 대조합니다.
import { pickQuestions, type QuestionPick } from "../pick.ts";
import { QUESTIONS } from "./mapping.ts";

/**
 * 문항 차례는 하루 흐름(아침에서 밤, AQ2-WR1)이고, 11번, 14번, 16번은 일상 문항으로 바꾼 후보 A(AQ2-WB1, AQ2-WR5).
 * 앞 판(AQ1-WR1)에서 3, 5, 8, 12번을 빼고 11, 14, 16번을 넣었습니다. 동점 처리가 문항 차례를 쓰므로 차례를 바꾸면 분포를 전수로 다시 잽니다(AQ2-R2).
 * writing이 문장 기준으로 바꾸면 이 목록과 원고 `map`을 함께 고칩니다.
 */
export const V2_PICKS: readonly QuestionPick[] = [
  { question: 7, options: [1, 3, 4, 5] },
  { question: 18, options: [1, 2] },
  { question: 2, options: [1, 2, 4, 5] },
  { question: 1, options: [1, 3, 4, 5] },
  { question: 11, options: [2, 4, 7] },
  { question: 16, options: [2, 3, 5, 6] },
  { question: 14, options: [1, 5, 7] },
  { question: 6, options: [2, 6, 7] },
  { question: 19, options: [1, 2, 3, 4] },
  { question: 10, options: [1, 3, 4, 6] },
  { question: 15, options: [1, 2, 4] },
  { question: 20, options: [1, 4, 7, 8] },
];

export const QUESTIONS_V2 = pickQuestions(QUESTIONS, V2_PICKS);
