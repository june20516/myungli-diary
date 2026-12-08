// 친구와 나 궁합 퍼센트(신년 취미 메모 3-1절). 두 결과 id만으로 정해지고, 같은 두 결과는 언제나 같은 숫자입니다.
import { AXES, type ResultProfile } from "./types.ts";

const MIN_PERCENT = 1;
const MAX_PERCENT = 99;
const BASE_PERCENT = 8;
const SPREAD_PERCENT = 90;
/** 쌍마다 고정된 흔들림 −3~+3. */
const JITTER_RANGE = 7;
const JITTER_OFFSET = 3;
/** 원점수 분모: 축 넷과 얻는 것. */
const RAW_PARTS = AXES.length + 1;

/** 32비트 FNV-1a(UTF-8 바이트). */
export function fnv1a32(text: string): number {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(text)) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/** 원점수 = 1 − (네 축 차이 합 + 얻는 것이 다르면 1) ÷ 5. */
export function rawCompatibility(a: ResultProfile, b: ResultProfile): number {
  return 1 - differenceSum(a, b) / RAW_PARTS;
}

function differenceSum(a: ResultProfile, b: ResultProfile): number {
  let sum = a.gain === b.gain ? 0 : 1;
  for (const axis of AXES) sum += Math.abs(a.axes[axis] - b.axes[axis]);
  return sum;
}

/** 축 값이 0.5 단위라 차이 합의 두 배는 정수입니다. 원점수를 부동소수 없이 묶는 열쇠. */
const rawKey = (a: ResultProfile, b: ResultProfile): number => Math.round(differenceSum(a, b) * 2);

const tables = new WeakMap<readonly ResultProfile[], ReadonlyMap<number, number>>();

/** 원점수 열쇠마다 순위 기반 퍼센트(흔들림 전). 같은 결과끼리를 넣은 모든 쌍이 기준입니다. */
function rankPercents(results: readonly ResultProfile[]): ReadonlyMap<number, number> {
  const cached = tables.get(results);
  if (cached) return cached;
  const keys: number[] = [];
  results.forEach((a, i) => results.slice(i).forEach((b) => keys.push(rawKey(a, b))));
  // 원점수 오름차순 = 차이 합 내림차순
  keys.sort((x, y) => y - x);
  const positions = new Map<number, number[]>();
  keys.forEach((key, position) => positions.set(key, [...(positions.get(key) ?? []), position]));
  const last = keys.length - 1;
  const table = new Map<number, number>();
  for (const [key, list] of positions) {
    const meanPosition = list.reduce((sum, position) => sum + position, 0) / list.length;
    table.set(key, Math.round(BASE_PERCENT + SPREAD_PERCENT * (last === 0 ? 1 : meanPosition / last)));
  }
  tables.set(results, table);
  return table;
}

function profileOf(results: readonly ResultProfile[], id: string): { profile: ResultProfile; index: number } {
  const index = results.findIndex((result) => result.id === id);
  const profile = results[index];
  if (profile === undefined) throw new Error(`모르는 결과 ${id}`);
  return { profile, index };
}

/** 흔들림 전 퍼센트(메모 예시 대조용). */
export function compatibilityBeforeJitter(results: readonly ResultProfile[], aId: string, bId: string): number {
  const a = profileOf(results, aId).profile;
  const b = profileOf(results, bId).profile;
  const percent = rankPercents(results).get(rawKey(a, b));
  if (percent === undefined) throw new Error(`${aId}|${bId}`);
  return percent;
}

/** 두 결과 id를 결과 표 순서로 정렬해 `a|b`로 잇습니다(writing `pairs`의 키와 같은 순서). */
export function pairKey(results: readonly ResultProfile[], aId: string, bId: string): readonly [string, string] {
  const a = profileOf(results, aId);
  const b = profileOf(results, bId);
  return a.index <= b.index ? [a.profile.id, b.profile.id] : [b.profile.id, a.profile.id];
}

/** 궁합 퍼센트 1~99. */
export function compatibility(results: readonly ResultProfile[], aId: string, bId: string): number {
  const [first, second] = pairKey(results, aId, bId);
  const jitter = (fnv1a32(`${first}|${second}`) % JITTER_RANGE) - JITTER_OFFSET;
  const percent = compatibilityBeforeJitter(results, first, second) + jitter;
  return Math.min(MAX_PERCENT, Math.max(MIN_PERCENT, percent));
}

/** 척도 구간: 0 = 1~24, 1 = 25~49, 2 = 50~74, 3 = 75~99. */
export type CompatibilityBand = 0 | 1 | 2 | 3;

export function compatibilityBand(percent: number): CompatibilityBand {
  if (percent >= 75) return 3;
  if (percent >= 50) return 2;
  if (percent >= 25) return 1;
  return 0;
}
