// 판정(신년 취미 메모 2절 "판정", 덤 취미는 4절). 테스트마다 대응표(ScoringModel)만 다르고 판정은 같습니다.
import { ELEMENTS, type Element } from "@myungli/saju";
import { AXES, type Axis, type Calibration, type Judgement, type ResultProfile, type ScoringModel } from "./types.ts";

/** 신호가 없는 축의 값. */
const NEUTRAL_AXIS = 0.5;
/** 같은 값으로 볼 차이. 평균(1/3 등)을 더한 거리가 계산 순서 때문에 미세하게 달라지는 것을 동률로 봅니다. */
const EPSILON = 1e-9;

/** 답에서 나온, 보정값과 사주에 상관없는 값. */
export interface ScoreParts {
  /** 대분류 원점수(model.groups 순서). */
  readonly groupScores: readonly number[];
  /** 결과마다 같이, 밖, 비용, 준비 차이 + gainWeight × 얻는 것 항(model.results 순서). */
  readonly distances: readonly number[];
}

interface Structure {
  /** 대분류마다 결과 번호들. */
  readonly members: readonly (readonly number[])[];
  /** 결과마다 대분류 번호. */
  readonly groupIndexOf: readonly number[];
  /** 오행마다, 대분류마다 그 오행 취미의 몫. */
  readonly lackingShare: Readonly<Record<Element, readonly number[]>>;
}

const structures = new WeakMap<readonly ResultProfile[], Structure>();

function structureOf(model: ScoringModel): Structure {
  const cached = structures.get(model.results);
  if (cached) return cached;
  const groupIndexOf = model.results.map((result) => {
    const index = model.groups.indexOf(result.group);
    if (index < 0) throw new Error(`결과 ${result.id}의 대분류 ${result.group}가 없음`);
    return index;
  });
  const members = model.groups.map((_, groupIndex) => groupIndexOf.flatMap((index, resultIndex) => (index === groupIndex ? [resultIndex] : [])));
  const lackingShare = Object.fromEntries(
    ELEMENTS.map((element) => [
      element,
      members.map((list) => (list.length === 0 ? 0 : list.filter((index) => model.results[index]?.element === element).length / list.length)),
    ]),
  ) as Record<Element, number[]>;
  const structure = { members, groupIndexOf, lackingShare };
  structures.set(model.results, structure);
  return structure;
}

/** 답을 대분류 원점수와 결과 거리로 바꿉니다. 답이 문항 수와 맞지 않거나 번호가 없으면 throw. */
export function scoreParts(model: ScoringModel, answers: readonly number[]): ScoreParts {
  if (answers.length !== model.questions.length) {
    throw new Error(`답 ${answers.length}개, 문항 ${model.questions.length}개`);
  }
  const groupScores = model.groups.map(() => 0);
  const axisSums: Record<Axis, { sum: number; count: number }> = {
    together: { sum: 0, count: 0 },
    outdoor: { sum: 0, count: 0 },
    cost: { sum: 0, count: 0 },
    prep: { sum: 0, count: 0 },
  };
  const gainCounts = new Map<string, number>();
  model.questions.forEach((question, index) => {
    const answer = answers[index];
    const choice = answer === undefined || !Number.isInteger(answer) ? undefined : question.choices[answer];
    if (choice === undefined) throw new Error(`문항 ${index + 1}의 답 ${answer}`);
    for (const [group, score] of Object.entries(choice.groups)) {
      if (score === undefined) continue;
      const groupIndex = model.groups.indexOf(group);
      if (groupIndex < 0) throw new Error(`모르는 대분류 ${group}`);
      groupScores[groupIndex] = (groupScores[groupIndex] ?? 0) + score;
    }
    for (const axis of AXES) {
      const value = choice.axes[axis];
      if (value === undefined) continue;
      axisSums[axis].sum += value;
      axisSums[axis].count += 1;
    }
    for (const gain of choice.gains) gainCounts.set(gain, (gainCounts.get(gain) ?? 0) + 1);
  });
  const axes = Object.fromEntries(AXES.map((axis) => [axis, axisSums[axis].count === 0 ? NEUTRAL_AXIS : axisSums[axis].sum / axisSums[axis].count])) as Record<Axis, number>;
  const maxGainCount = Math.max(0, ...gainCounts.values());
  const distances = model.results.map((result) => {
    let distance = 0;
    for (const axis of AXES) distance += Math.abs(axes[axis] - result.axes[axis]);
    const gainRatio = maxGainCount === 0 ? 0 : (gainCounts.get(result.gain) ?? 0) / maxGainCount;
    return distance + model.gainWeight * (1 - gainRatio);
  });
  return { groupScores, distances };
}

/** 판정 1, 3단계: 대분류를 고르고 그 안에서 가장 가까운 결과의 번호. 동률이면 앞의 것. */
export function pickResult(model: ScoringModel, parts: ScoreParts, lacking: Element | null, calibration: Calibration = model.calibration): number {
  const structure = structureOf(model);
  let bestGroup = -1;
  let bestGroupScore = -Infinity;
  model.groups.forEach((group, groupIndex) => {
    const share = lacking === null ? 0 : (structure.lackingShare[lacking][groupIndex] ?? 0);
    const score = (parts.groupScores[groupIndex] ?? 0) - (calibration.groupBias[group] ?? 0) + share * model.sajuBonus.group;
    if (score > bestGroupScore + EPSILON) {
      bestGroup = groupIndex;
      bestGroupScore = score;
    }
  });
  let bestResult = -1;
  let bestDistance = Infinity;
  for (const resultIndex of structure.members[bestGroup] ?? []) {
    const result = model.results[resultIndex];
    if (result === undefined) continue;
    const bonus = lacking !== null && result.element === lacking ? model.sajuBonus.result : 0;
    const distance = (parts.distances[resultIndex] ?? 0) + (calibration.resultBias[result.id] ?? 0) - bonus;
    if (distance < bestDistance - EPSILON) {
      bestResult = resultIndex;
      bestDistance = distance;
    }
  }
  if (bestResult < 0) throw new Error("결과를 고르지 못함");
  return bestResult;
}

function resultId(model: ScoringModel, index: number): string {
  const result = model.results[index];
  if (result === undefined) throw new Error(`결과 번호 ${index}`);
  return result.id;
}

/** 답(문항마다 고른 선택지 번호)과 모자란 기운으로 결과를 냅니다. 답이 문항 수와 맞지 않거나 번호가 없으면 throw. */
export function judge(model: ScoringModel, answers: readonly number[], lacking: Element | null): Judgement {
  const parts = scoreParts(model, answers);
  const answerOnlyId = resultId(model, pickResult(model, parts, null));
  return { resultId: lacking === null ? answerOnlyId : resultId(model, pickResult(model, parts, lacking)), answerOnlyId, lacking };
}

/** 덤 취미 번호(bonusHobby와 같음). 후보가 없으면 -1. */
export function pickBonus(model: ScoringModel, parts: ScoreParts, lacking: Element, excludeIndex: number): number {
  const structure = structureOf(model);
  let best = -1;
  let bestDistance = Infinity;
  let bestGroupScore = -Infinity;
  model.results.forEach((result, index) => {
    if (result.element !== lacking || index === excludeIndex) return;
    const distance = parts.distances[index] ?? 0;
    const groupScore = parts.groupScores[structure.groupIndexOf[index] ?? -1] ?? 0;
    const closer = distance < bestDistance - EPSILON;
    const tied = !closer && Math.abs(distance - bestDistance) <= EPSILON;
    if (closer || (tied && groupScore > bestGroupScore)) {
      best = index;
      bestDistance = distance;
      bestGroupScore = groupScore;
    }
  });
  return best;
}

/**
 * 덤 취미(메모 4절): 결과가 모자란 기운 취미가 아닐 때 보여 줄 모자란 기운 취미 하나.
 * 후보는 모자란 기운 취미 전부(결과 자신 뺌), 보정값과 가점을 뺀 거리가 가장 가까운 것.
 * 같으면 그 취미 대분류의 원점수가 높은 쪽, 그래도 같으면 결과 순서. 후보가 없으면 null.
 */
export function bonusHobby(model: ScoringModel, answers: readonly number[], lacking: Element, excludeId: string): string | null {
  const index = pickBonus(model, scoreParts(model, answers), lacking, model.results.findIndex((result) => result.id === excludeId));
  return index < 0 ? null : resultId(model, index);
}
