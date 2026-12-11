// v2 점수표 고르기(AQ1-WB1): v1 점수표에서 남길 문항과 선택지 번호만 고릅니다. 점수는 새로 정하지 않습니다.
// 번호는 지휘 메모 2절 표와 같은 1부터 센 번호입니다. 문항 차례는 목록 차례(화면 차례, AQ2 하루 흐름)이고, 선택지는 v1 순서를 지킵니다.
// 신년 목표는 동점 처리가 문항 차례를 쓰므로 차례를 바꾸면 분포도 다시 잽니다(AQ2-R2 전수).

export interface QuestionPick {
  /** v1 문항 번호(1부터). */
  readonly question: number;
  /** 남길 v1 선택지 번호(1부터, 오름차순). */
  readonly options: readonly number[];
}

/** 번호 목록대로 v1 문항마다 선택지를 골라 냅니다. 없는 번호, 두 번 고른 문항, 선택지 순서가 어긋난 번호는 throw. */
export function pickQuestions<Choice>(source: readonly (readonly Choice[])[], picks: readonly QuestionPick[]): readonly (readonly Choice[])[] {
  const seen = new Set<number>();
  return picks.map((pick) => {
    if (seen.has(pick.question)) throw new Error(`v1 문항 ${pick.question}을 두 번 고름`);
    seen.add(pick.question);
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
