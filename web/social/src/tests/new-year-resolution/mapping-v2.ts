// 신년 목표 v2 점수표(AQ1-WB1): v1 점수표(mapping.ts)에서 남길 문항과 선택지 번호를 고릅니다(고르기 규칙은 ../pick.ts).
// writing이 선택지를 새로 써 v1에 없는 점수가 된 자리는 v2 자체 점수(`own`)입니다(AQ6-CR1).
// 문장은 writing v2 원고(`new-year-resolution-v2.ko.yaml`)이고, 테스트가 원고의 선택지 `map` 표시와 이 점수를 대조합니다.
import type { GoalChoice } from "@myungli/quiz";
import { pickQuestions, type QuestionPick } from "../pick.ts";
import { choice, QUESTIONS } from "./mapping.ts";

/** v2 자체 점수 선택지. */
const own = (...args: Parameters<typeof choice>): { readonly own: GoalChoice } => ({ own: choice(...args) });

/**
 * 문항 차례는 하루 흐름(아침에서 밤, AQ2-WR1)이고, 11번, 14번, 16번은 일상 문항으로 바꾼 후보 A(AQ2-WB1, AQ2-WR5).
 * 앞 판(AQ1-WR1)에서 3, 5, 8, 12번을 빼고 11, 14, 16번을 넣었습니다. 동점 처리가 문항 차례를 쓰므로 차례를 바꾸면 분포를 전수로 다시 잽니다(AQ2-R2).
 * writing이 문장 기준으로 바꾸면 이 목록과 원고 `map`을 함께 고칩니다.
 */
export const V2_PICKS: readonly QuestionPick<GoalChoice>[] = [
  // AQ6: 2번 선택지(홈 화면)를 새로 씀. AQ6-CR3 분포 맞춤으로 1, 2, 4번 점수를 writing이 다시 조정
  { question: 7, options: [own({}, { log: 1, routine: 2 }), own({}, { easy: 1 }), 4, own({ mind: 1 }, {})] },
  // AQ6-CR3: 두 선택지 점수 다시 조정
  { question: 18, options: [own({ work: 1 }, { log: 1 }), own({ mind: 1 }, { easy: 1 })] },
  { question: 2, options: [1, 2, 4, 5] },
  { question: 1, options: [1, 3, 4, 5] },
  // AQ6: 퇴근 지하철 문항을 흔한 행동으로 다시 씀(Charter 2), 선택지 셋 모두 자체 점수(AQ6-CR3로 2, 3번 다시 조정)
  { question: 11, options: [own({}, { easy: 1 }), own({ mind: 2 }, {}), own({ money: 1 }, {})] },
  { question: 16, options: [2, 3, 5, 6] },
  // AQ6: 단톡방 3번 선택지를 새로 씀. AQ6-CR3로 1, 3번 점수 다시 조정
  { question: 14, options: [own({}, { crew: 2, log: 1 }), 5, own({ travel: 1, people: 1 }, {})] },
  // AQ6-CR3: 3번 점수 다시 조정
  { question: 6, options: [2, 6, own({ money: 2 }, {})] },
  { question: 19, options: [1, 2, 3, 4] },
  { question: 10, options: [1, 3, 4, 6] },
  // AQ6: 크레디트 선택지를 새로 씀. AQ6-CR3로 2, 3번 점수 다시 조정
  { question: 15, options: [1, own({ study: 1 }, { log: 1 }), own({ people: 2 }, {})] },
  { question: 20, options: [1, 4, 7, 8] },
];

export const QUESTIONS_V2 = pickQuestions(QUESTIONS, V2_PICKS);
