// 무작위 응답 시뮬레이션(메모 2절 4, 5). 보정값을 맞추고 분포 테스트에 씁니다.
import { ELEMENTS, type Element } from "@myungli/saju";
import { pickBonus, pickResult, scoreParts } from "./score.ts";
import type { ScoringModel } from "./types.ts";

/** 32비트 seed 난수 [0, 1). */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export interface SimulationResult {
  /** 결과 id → 나온 횟수(결과 순서). */
  readonly counts: ReadonlyMap<string, number>;
  /** 사주를 섞은 결과가 답만의 결과와 다른 비율. */
  readonly changedRate: number;
  /** 결과가 모자란 기운 취미인 비율. */
  readonly lackingHitRate: number;
  /** 결과가 모자란 기운 취미가 아닐 때 고른 덤 취미 → 횟수. */
  readonly bonusCounts: ReadonlyMap<string, number>;
}

const randomIndex = (random: () => number, length: number): number => Math.floor(random() * length);

/** 선택지를 고르게 무작위로 고르고, withSaju면 모자란 기운도 다섯 중 고르게 고릅니다. */
export function simulate(model: ScoringModel, runs: number, seed: number, withSaju: boolean): SimulationResult {
  const random = mulberry32(seed);
  const counts = new Map<string, number>(model.results.map((result) => [result.id, 0]));
  const bonusCounts = new Map<string, number>();
  let changed = 0;
  let lackingHit = 0;
  for (let run = 0; run < runs; run++) {
    const answers = model.questions.map((question) => randomIndex(random, question.choices.length));
    const lacking: Element | null = withSaju ? (ELEMENTS[randomIndex(random, ELEMENTS.length)] ?? null) : null;
    const parts = scoreParts(model, answers);
    const answerOnly = pickResult(model, parts, null);
    const result = lacking === null ? answerOnly : pickResult(model, parts, lacking);
    const resultId = model.results[result]?.id ?? "";
    counts.set(resultId, (counts.get(resultId) ?? 0) + 1);
    if (result !== answerOnly) changed++;
    if (lacking === null) continue;
    if (model.results[result]?.element === lacking) {
      lackingHit++;
      continue;
    }
    const bonus = model.results[pickBonus(model, parts, lacking, result)]?.id;
    if (bonus !== undefined) bonusCounts.set(bonus, (bonusCounts.get(bonus) ?? 0) + 1);
  }
  return { counts, changedRate: changed / runs, lackingHitRate: lackingHit / runs, bonusCounts };
}
