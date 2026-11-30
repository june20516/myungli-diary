// 판정(신년 취미 메모 2절 "판정", 덤 취미는 4절). 테스트마다 대응표(ScoringModel)만 다르고 판정은 같습니다.
import type { Element } from "@myungli/saju";
import { AXES, type Axis, type Judgement, type ResultProfile, type ScoringModel } from "./types.ts";

/** 신호가 없는 축의 값. */
const NEUTRAL_AXIS = 0.5;
/** 같은 값으로 볼 차이. 평균(1/3 등)을 더한 거리가 계산 순서 때문에 미세하게 달라지는 것을 동률로 봅니다. */
const EPSILON = 1e-9;

interface Signals {
  /** 대분류 원점수(보정 전). */
  readonly groupScores: ReadonlyMap<string, number>;
  readonly axes: Readonly<Record<Axis, number>>;
  readonly gainCounts: ReadonlyMap<string, number>;
  readonly maxGainCount: number;
}

function collectSignals(model: ScoringModel, answers: readonly number[]): Signals {
  if (answers.length !== model.questions.length) {
    throw new Error(`답 ${answers.length}개, 문항 ${model.questions.length}개`);
  }
  const groupScores = new Map<string, number>(model.groups.map((group) => [group, 0]));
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
      if (!groupScores.has(group)) throw new Error(`모르는 대분류 ${group}`);
      groupScores.set(group, (groupScores.get(group) ?? 0) + score);
    }
    for (const axis of AXES) {
      const value = choice.axes[axis];
      if (value === undefined) continue;
      axisSums[axis].sum += value;
      axisSums[axis].count += 1;
    }
    for (const gain of choice.gains) gainCounts.set(gain, (gainCounts.get(gain) ?? 0) + 1);
  });
  const average = (axis: Axis): number => {
    const { sum, count } = axisSums[axis];
    return count === 0 ? NEUTRAL_AXIS : sum / count;
  };
  return {
    groupScores,
    axes: { together: average("together"), outdoor: average("outdoor"), cost: average("cost"), prep: average("prep") },
    gainCounts,
    maxGainCount: Math.max(0, ...gainCounts.values()),
  };
}

/** 같이, 밖, 비용, 준비 차이 + gainWeight × 얻는 것 항. 보정값과 가점은 넣지 않습니다. */
function baseDistance(model: ScoringModel, signals: Signals, result: ResultProfile): number {
  let distance = 0;
  for (const axis of AXES) distance += Math.abs(signals.axes[axis] - result.axes[axis]);
  const gainRatio = signals.maxGainCount === 0 ? 0 : (signals.gainCounts.get(result.gain) ?? 0) / signals.maxGainCount;
  return distance + model.gainWeight * (1 - gainRatio);
}

/** 가장 작은 값의 항목. 같으면 앞의 것. */
function minBy<T>(items: readonly T[], score: (item: T) => number): T | undefined {
  let best: T | undefined;
  let bestScore = Infinity;
  for (const item of items) {
    const value = score(item);
    if (value < bestScore - EPSILON) {
      best = item;
      bestScore = value;
    }
  }
  return best;
}

function pick(model: ScoringModel, signals: Signals, lacking: Element | null): string {
  const groupResults = (group: string): ResultProfile[] => model.results.filter((result) => result.group === group);
  const group = minBy(model.groups, (id) => {
    const raw = signals.groupScores.get(id) ?? 0;
    const members = groupResults(id);
    const lackingShare = lacking === null || members.length === 0 ? 0 : members.filter((result) => result.element === lacking).length / members.length;
    // 큰 점수가 이기므로 부호를 바꿔 가장 작은 것을 고릅니다.
    return -(raw - (model.calibration.groupBias[id] ?? 0) + lackingShare * model.sajuBonus.group);
  });
  if (group === undefined) throw new Error("대분류가 없음");
  const result = minBy(groupResults(group), (candidate) => {
    const bonus = lacking !== null && candidate.element === lacking ? model.sajuBonus.result : 0;
    return baseDistance(model, signals, candidate) + (model.calibration.resultBias[candidate.id] ?? 0) - bonus;
  });
  if (result === undefined) throw new Error(`대분류 ${group}에 결과가 없음`);
  return result.id;
}

/** 답(문항마다 고른 선택지 번호)과 모자란 기운으로 결과를 냅니다. 답이 문항 수와 맞지 않거나 번호가 없으면 throw. */
export function judge(model: ScoringModel, answers: readonly number[], lacking: Element | null): Judgement {
  const signals = collectSignals(model, answers);
  const answerOnlyId = pick(model, signals, null);
  return { resultId: lacking === null ? answerOnlyId : pick(model, signals, lacking), answerOnlyId, lacking };
}

/**
 * 덤 취미(메모 4절): 결과가 모자란 기운 취미가 아닐 때 보여 줄 모자란 기운 취미 하나.
 * 후보는 모자란 기운 취미 전부(결과 자신 뺌), 보정값과 가점을 뺀 거리가 가장 가까운 것.
 * 같으면 그 취미 대분류의 원점수가 높은 쪽, 그래도 같으면 결과 순서. 후보가 없으면 null.
 */
export function bonusHobby(model: ScoringModel, answers: readonly number[], lacking: Element, excludeId: string): string | null {
  const signals = collectSignals(model, answers);
  const candidates = model.results.filter((result) => result.element === lacking && result.id !== excludeId);
  let best: ResultProfile | null = null;
  let bestDistance = Infinity;
  let bestGroupScore = -Infinity;
  for (const candidate of candidates) {
    const distance = baseDistance(model, signals, candidate);
    const groupScore = signals.groupScores.get(candidate.group) ?? 0;
    const closer = distance < bestDistance - EPSILON;
    const tied = !closer && Math.abs(distance - bestDistance) <= EPSILON;
    if (closer || (tied && groupScore > bestGroupScore)) {
      best = candidate;
      bestDistance = distance;
      bestGroupScore = groupScore;
    }
  }
  return best?.id ?? null;
}
