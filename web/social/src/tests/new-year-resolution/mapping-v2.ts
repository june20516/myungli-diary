// 신년 목표 v2 점수표(AQ1-WB1): v1 점수표(mapping.ts)에서 남길 문항과 선택지 번호만 고릅니다. 점수는 새로 정하지 않습니다.
// 번호는 지휘 메모 2절 표와 같은 1부터 센 번호이고, 문항과 선택지 순서는 v1 순서를 지킵니다(동점 처리가 순서를 씀).
// 문장은 writing v2 원고(`new-year-resolution-v2.ko.yaml`)이고, 테스트가 원고의 선택지 `map` 표시와 이 점수를 대조합니다.
import type { GoalChoice } from "@myungli/quiz";
import { QUESTIONS } from "./mapping.ts";

export interface QuestionPick {
  /** v1 문항 번호(1부터). */
  readonly question: number;
  /** 남길 v1 선택지 번호(1부터, 오름차순). */
  readonly options: readonly number[];
}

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

/** 번호 목록대로 v1 점수표에서 문항과 선택지를 골라 냅니다. 없는 번호, 순서가 어긋난 번호는 throw. */
export function pickQuestions(source: readonly (readonly GoalChoice[])[], picks: readonly QuestionPick[]): readonly (readonly GoalChoice[])[] {
  return picks.map((pick, index) => {
    const previous = picks[index - 1];
    if (previous !== undefined && previous.question >= pick.question) throw new Error(`v2 문항 번호 순서: ${previous.question} 뒤 ${pick.question}`);
    const choices = source[pick.question - 1];
    if (choices === undefined) throw new Error(`v1 문항 ${pick.question} 없음`);
    return pick.options.map((option, optionIndex) => {
      const before = pick.options[optionIndex - 1];
      if (before !== undefined && before >= option) throw new Error(`v1 문항 ${pick.question} 선택지 번호 순서: ${before} 뒤 ${option}`);
      const choice = choices[option - 1];
      if (choice === undefined) throw new Error(`v1 문항 ${pick.question}에 선택지 ${option} 없음`);
      return choice;
    });
  });
}

export const QUESTIONS_V2 = pickQuestions(QUESTIONS, V2_PICKS);
