// 보정값 맞추기(메모 2절 4, 5). 무작위 답과 무작위 모자란 기운 표본을 한 번 뽑아 두고,
// 사주 없음과 있음 두 경우의 분포가 함께 고르게(대분류 1/대분류 수, 결과 1/결과 수) 되도록 보정값을 하나씩 탐색합니다.
// 대분류 원점수가 정수라, 사주 없음에서 차이가 1 미만인 대분류 보정값은 동점을 누가 가져가는지(순서)만 정합니다.
// 그래서 1) 사주 없음 분포가 가장 고른 동점 순서를 모든 순열에서 고르고, 2) 그 순서와 폭(1 미만)을 지키며
// 두 경우 분포가 함께 고르게 되도록 값을 하나씩 탐색합니다. 결과 보정값은 거리(소수)에 더해지므로 2)에서 함께 탐색합니다.
import { ELEMENTS, type Element } from "@myungli/saju";
import { mulberry32 } from "./random.ts";
import { pickResult, scoreParts, type ScoreParts } from "./score.ts";
import type { Calibration, ScoringModel } from "./types.ts";

export interface CalibrateOptions {
  readonly runs: number;
  readonly seed: number;
  /** 모든 보정값을 한 번씩 훑는 횟수. */
  readonly sweeps: number;
}

interface Sample {
  readonly parts: ScoreParts;
  readonly lacking: Element;
}

const STEPS = [0.8, 0.4, 0.2, 0.1, 0.05, 0.02];
const round3 = (value: number): number => Math.round(value * 1000) / 1000;

export function drawSamples(model: ScoringModel, runs: number, seed: number): Sample[] {
  const random = mulberry32(seed);
  return Array.from({ length: runs }, () => {
    const answers = model.questions.map((question) => Math.floor(random() * question.choices.length));
    const lacking = ELEMENTS[Math.floor(random() * ELEMENTS.length)] ?? "wood";
    return { parts: scoreParts(model, answers), lacking };
  });
}

/** 두 경우 분포가 고른 정도(작을수록 좋음): 대분류와 결과 몫의 상대 편차 제곱합. */
export function unevenness(model: ScoringModel, samples: readonly Sample[], calibration: Calibration): number {
  const groupCount = model.groups.length;
  const resultCount = model.results.length;
  const groupIndex = model.results.map((result) => model.groups.indexOf(result.group));
  let loss = 0;
  for (const withSaju of [false, true]) {
    const counts = new Array<number>(resultCount).fill(0);
    for (const sample of samples) {
      const index = pickResult(model, sample.parts, withSaju ? sample.lacking : null, calibration);
      counts[index] = (counts[index] ?? 0) + 1;
    }
    const groups = new Array<number>(groupCount).fill(0);
    counts.forEach((count, index) => {
      const group = groupIndex[index] ?? 0;
      groups[group] = (groups[group] ?? 0) + count;
    });
    for (const count of groups) loss += ((count / samples.length) * groupCount - 1) ** 2;
    for (const count of counts) loss += ((count / samples.length) * resultCount - 1) ** 2;
  }
  return loss;
}

/** 대분류 보정값의 최대 폭. 이보다 작아야 사주 없음에서 동점 순서만 바꿉니다. */
const GROUP_BIAS_SPAN = 0.99;
/** 순서를 나타내는 처음 값의 간격. */
const ORDER_GAP = 0.1;
/** 탐색 중에도 지킬 이웃 순서 사이 최소 간격. 판정은 아주 작은 차이를 동점으로 봅니다. */
const MIN_ORDER_GAP = 0.005;

function permutations(items: readonly number[]): number[][] {
  if (items.length <= 1) return [[...items]];
  return items.flatMap((item, index) => permutations([...items.slice(0, index), ...items.slice(index + 1)]).map((rest) => [item, ...rest]));
}

/** 사주 없음에서 동점 순서(앞일수록 동점을 가져감)마다 대분류 분포의 고르지 않음이 가장 작은 것. */
function bestTieOrder(model: ScoringModel, samples: readonly Sample[]): number[] {
  const groupCount = model.groups.length;
  // 표본마다 최고점 대분류 집합(비트)
  const maskCounts = new Map<number, number>();
  for (const { parts } of samples) {
    const max = Math.max(...parts.groupScores);
    let mask = 0;
    parts.groupScores.forEach((score, index) => {
      if (score === max) mask |= 1 << index;
    });
    maskCounts.set(mask, (maskCounts.get(mask) ?? 0) + 1);
  }
  let best: number[] = [];
  let bestLoss = Infinity;
  for (const order of permutations([...Array(groupCount).keys()])) {
    const shares = new Array<number>(groupCount).fill(0);
    for (const [mask, count] of maskCounts) {
      const winner = order.find((group) => (mask & (1 << group)) !== 0) ?? 0;
      shares[winner] = (shares[winner] ?? 0) + count;
    }
    const loss = shares.reduce((sum, count) => sum + ((count / samples.length) * groupCount - 1) ** 2, 0);
    if (loss < bestLoss) {
      bestLoss = loss;
      best = order;
    }
  }
  return best;
}

export function calibrate(model: ScoringModel, options: CalibrateOptions): Calibration {
  const samples = drawSamples(model, options.runs, options.seed);
  const order = bestTieOrder(model, samples);
  const rank = new Map(order.map((group, position) => [model.groups[group] ?? "", position]));
  // 앞 순서일수록 작은 보정값(동점에서 이김)
  const groupBias: Record<string, number> = Object.fromEntries(model.groups.map((group) => [group, (rank.get(group) ?? 0) * ORDER_GAP]));
  const resultBias: Record<string, number> = Object.fromEntries(model.results.map((result) => [result.id, 0]));
  const current = (): Calibration => ({ groupBias: { ...groupBias }, resultBias: { ...resultBias } });
  const keepsOrder = (): boolean => {
    const values = order.map((group) => groupBias[model.groups[group] ?? ""] ?? 0);
    const increasing = values.every((value, index) => index === 0 || value >= (values[index - 1] ?? 0) + MIN_ORDER_GAP);
    return increasing && Math.max(...values) - Math.min(...values) < GROUP_BIAS_SPAN;
  };
  let best = unevenness(model, samples, current());
  const tune = (record: Record<string, number>, key: string, valid: () => boolean): void => {
    for (const step of STEPS) {
      for (const direction of [1, -1]) {
        const before = record[key] ?? 0;
        record[key] = before + direction * step;
        if (!valid()) {
          record[key] = before;
          continue;
        }
        const loss = unevenness(model, samples, current());
        if (loss < best) best = loss;
        else record[key] = before;
      }
    }
  };
  for (let sweep = 0; sweep < options.sweeps; sweep++) {
    for (const group of model.groups) tune(groupBias, group, keepsOrder);
    for (const result of model.results) tune(resultBias, result.id, () => true);
  }
  // 대분류 보정값은 상대값이라 가장 작은 값을 0으로 둡니다.
  const minGroup = Math.min(...Object.values(groupBias));
  return {
    groupBias: Object.fromEntries(model.groups.map((group) => [group, round3((groupBias[group] ?? 0) - minGroup)])),
    resultBias: Object.fromEntries(model.results.map((result) => [result.id, round3(resultBias[result.id] ?? 0)])),
  };
}
