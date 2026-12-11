// v2 점수표 고르기(AQ1-WB1): v1 점수표에서 남길 문항과 선택지 번호를 고릅니다.
// 번호는 지휘 메모 2절 표와 같은 1부터 센 번호입니다. 문항 차례는 목록 차례(화면 차례, AQ2 하루 흐름)이고, 선택지는 v1 순서를 지킵니다.
// writing이 v2 원고 선택지를 새로 써 v1에 없는 점수가 생기면 그 자리만 v2 자체 점수(`own`)로 둡니다(AQ6-CR1). v1 점수표는 그대로입니다.
// 신년 목표는 동점 처리가 문항 차례를 쓰므로 차례를 바꾸면 분포도 다시 잽니다(AQ2-R2 전수).

/** v1 선택지 번호(1부터), 또는 v1에 없는 v2 자체 점수. */
export type PickOption<Choice> = number | { readonly own: Choice };

/** 자체 점수를 쓰지 않는 점수표(Choice 생략)는 번호만 둡니다. */
export interface QuestionPick<Choice = never> {
  /** v1 문항 번호(1부터). 선택지가 모두 자체 점수여도 어느 v1 문항에서 왔는지 남깁니다. */
  readonly question: number;
  /** 화면 차례의 선택지. 번호끼리는 오름차순(v1 순서). */
  readonly options: [Choice] extends [never] ? readonly number[] : readonly PickOption<Choice>[];
}

/** 번호 목록대로 v1 문항마다 선택지를 골라 냅니다. 없는 번호, 두 번 고른 문항, 선택지 순서가 어긋난 번호는 throw. */
export function pickQuestions<Choice>(source: readonly (readonly Choice[])[], picks: readonly QuestionPick<Choice>[]): readonly (readonly Choice[])[] {
  const seen = new Set<number>();
  return picks.map((pick) => {
    if (seen.has(pick.question)) throw new Error(`v1 문항 ${pick.question}을 두 번 고름`);
    seen.add(pick.question);
    const choices = source[pick.question - 1];
    if (choices === undefined) throw new Error(`v1 문항 ${pick.question} 없음`);
    let before: number | undefined;
    const options: readonly PickOption<Choice>[] = pick.options;
    return options.map((option) => {
      if (typeof option !== "number") return option.own;
      if (before !== undefined && before >= option) throw new Error(`v1 문항 ${pick.question} 선택지 번호 순서: ${before} 뒤 ${option}`);
      before = option;
      const choice = choices[option - 1];
      if (choice === undefined) throw new Error(`v1 문항 ${pick.question}에 선택지 ${option} 없음`);
      return choice;
    });
  });
}
