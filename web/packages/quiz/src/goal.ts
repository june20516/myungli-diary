// 신년 목표 판정(WB2-2 메모 2절 "판정"). 대상과 방식의 점수표(GoalModel)만 테스트마다 다르고 판정은 같습니다.

/** 선택지 하나가 대상과 방식에 주는 점수. 점수가 없는 값은 비웁니다. */
export interface GoalChoice {
  readonly targets: Partial<Record<string, number>>;
  readonly ways: Partial<Record<string, number>>;
}

export interface GoalModel {
  /** 대상 값(동점이고 점수를 받은 적 없을 때의 순서). */
  readonly targets: readonly string[];
  /** 방식 값(동점이고 점수를 받은 적 없을 때의 순서). */
  readonly ways: readonly string[];
  /** 문항마다 선택지. */
  readonly questions: readonly (readonly GoalChoice[])[];
  /** 운 대상 점수에 얹는 사주 가점. */
  readonly luckBonus: number;
}

/** match: 운 대상 = 내 대상, answer: 답이 주, luck: 운이 주, none: 생년월일 없음. */
export type GoalCase = "match" | "answer" | "luck" | "none";

export interface GoalJudgement {
  /** `<주 대상>-<방식>` */
  readonly resultId: string;
  readonly way: string;
  /** 주 결심 대상. */
  readonly main: string;
  /** 곁 결심 대상. match면 null. */
  readonly side: string | null;
  /** 답에서 가장 높은 대상. */
  readonly mine: string;
  /** 운 대상. 생년월일이 없으면 null. */
  readonly luck: string | null;
  readonly goalCase: GoalCase;
  /** 대상 값마다 점수 ÷ 최대 점수. */
  readonly targetScores: Readonly<Record<string, number>>;
  /** 방식 값마다 점수 ÷ 최대 점수. */
  readonly wayScores: Readonly<Record<string, number>>;
}

export interface WayEvidence {
  /** 0부터 센 문항 번호. */
  readonly question: number;
  /** 0부터 센 선택지 번호. */
  readonly option: number;
  readonly points: number;
}

type Kind = "targets" | "ways";

/** 같은 값으로 볼 차이. 점수는 작은 정수 합 ÷ 작은 정수라 서로 다른 값의 차는 이보다 훨씬 크고, 0.2 + 0.1 같은 부동소수 오차만 걸러냅니다. */
const EPSILON = 1e-9;

/** 값마다 최대 점수(문항마다 그 값에 가장 높은 점수를 주는 선택지의 점수 합). 0인 값이 있으면 모델 오류로 throw. */
export function goalMaxScores(model: GoalModel): { targets: Record<string, number>; ways: Record<string, number> } {
  const maxOf = (kind: Kind): Record<string, number> => {
    const result: Record<string, number> = {};
    for (const value of model[kind]) {
      let sum = 0;
      for (const question of model.questions) {
        sum += Math.max(0, ...question.map((choice) => choice[kind][value] ?? 0));
      }
      if (sum <= 0) throw new Error(`${kind} ${value}의 최대 점수가 0`);
      result[value] = sum;
    }
    return result;
  };
  return { targets: maxOf("targets"), ways: maxOf("ways") };
}

/** 답(문항마다 고른 선택지 번호)이 문항 수와 맞고 번호가 있는지 보고 고른 선택지를 냅니다. 아니면 throw. */
function chosenChoices(model: GoalModel, answers: readonly number[]): readonly GoalChoice[] {
  if (answers.length !== model.questions.length) {
    throw new Error(`답 ${answers.length}개, 문항 ${model.questions.length}개`);
  }
  return model.questions.map((question, index) => {
    const answer = answers[index];
    const choice = answer === undefined || !Number.isInteger(answer) ? undefined : question[answer];
    if (choice === undefined) throw new Error(`문항 ${index + 1}의 답 ${answer}`);
    return choice;
  });
}

interface Ranked {
  /** 점수가 높은 순. 동점이면 처음 점수를 받은 문항이 앞, 한 번도 못 받은 값은 뒤(model 배열 순서). */
  readonly order: readonly string[];
  /** 값마다 합 ÷ 최대 점수. */
  readonly scores: Record<string, number>;
  /** 정규화 점수(합 ÷ 최대 점수) 비교. 양수면 a가 높고 같은 비율이면 0. 교차 곱으로 정수끼리 비교해 의도가 분명합니다. */
  readonly compare: (a: string, b: string) => number;
}

function rank(model: GoalModel, choices: readonly GoalChoice[], kind: Kind, maxScores: Record<string, number>): Ranked {
  const sums: Record<string, number> = {};
  const scores: Record<string, number> = {};
  const firstScored: Record<string, number> = {};
  const maxOf = (value: string): number => {
    const max = maxScores[value];
    if (max === undefined) throw new Error(`${kind} ${value}의 최대 점수가 없음`);
    return max;
  };
  for (const value of model[kind]) {
    let sum = 0;
    choices.forEach((choice, index) => {
      const points = choice[kind][value] ?? 0;
      if (points <= 0) return;
      sum += points;
      firstScored[value] ??= index;
    });
    sums[value] = sum;
    scores[value] = sum / maxOf(value);
  }
  const compare = (a: string, b: string): number => (sums[a] ?? 0) * maxOf(b) - (sums[b] ?? 0) * maxOf(a);
  const position = (value: string): number => model[kind].indexOf(value);
  const order = [...model[kind]].sort(
    (a, b) => compare(b, a) || (firstScored[a] ?? Infinity) - (firstScored[b] ?? Infinity) || position(a) - position(b),
  );
  return { order, scores, compare };
}

function first(values: readonly string[], what: string): string {
  const value = values[0];
  if (value === undefined) throw new Error(`${what}이 비어 있음`);
  return value;
}

/**
 * 답과 올해 기운 대상(정, 기. 생년월일이 없으면 null)으로 결과를 냅니다.
 * 답이 문항 수와 맞지 않거나 번호가 없으면, 운 대상이 모델에 없거나 서로 같으면 throw.
 */
export function judgeGoal(model: GoalModel, answers: readonly number[], luckTargets: readonly [ding: string, ji: string] | null): GoalJudgement {
  const choices = chosenChoices(model, answers);
  const max = goalMaxScores(model);
  const targetRank = rank(model, choices, "targets", max.targets);
  const wayRank = rank(model, choices, "ways", max.ways);
  const way = first(wayRank.order, "방식");
  const mine = first(targetRank.order, "대상");
  const score = (target: string): number => targetRank.scores[target] ?? 0;

  let luck: string | null = null;
  let main = mine;
  let side: string | null = targetRank.order[1] ?? null;
  let goalCase: GoalCase = "none";
  if (luckTargets !== null) {
    const [ding, ji] = luckTargets;
    if (!model.targets.includes(ding) || !model.targets.includes(ji) || ding === ji) {
      throw new Error(`운 대상 ${ding}, ${ji}`);
    }
    luck = targetRank.compare(ji, ding) > 0 ? ji : ding;
    if (luck === mine) {
      goalCase = "match";
      side = null;
    } else if (score(luck) + model.luckBonus - score(mine) > EPSILON) {
      goalCase = "luck";
      main = luck;
      side = mine;
    } else {
      goalCase = "answer";
      side = luck;
    }
  }
  return { resultId: `${main}-${way}`, way, main, side, mine, luck, goalCase, targetScores: targetRank.scores, wayScores: wayRank.scores };
}

/** 이긴 방식에 점수를 준 답을 점수 내림차순(같으면 문항 순서)으로 최대 limit개. */
export function wayEvidence(model: GoalModel, answers: readonly number[], way: string, limit = 3): readonly WayEvidence[] {
  const choices = chosenChoices(model, answers);
  const evidence = choices.flatMap((choice, question) => {
    const points = choice.ways[way] ?? 0;
    // chosenChoices가 번호를 이미 검증함. ?? 0은 noUncheckedIndexedAccess 타입용
    return points > 0 ? [{ question, option: answers[question] ?? 0, points }] : [];
  });
  return evidence.sort((a, b) => b.points - a.points || a.question - b.question).slice(0, limit);
}
