import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';

import type { components } from '../api/gen/schema';

type Profile = components['schemas']['Profile'];

/**
 * 사주 지문. 사주에서 나온 캐시 키의 일부입니다.
 *
 * 출생 정보 전체와 현재 시간대만 넣습니다. 호칭, 언어, 알림은 사주를 바꾸지 않습니다.
 */
export function sajuFingerprint({
  birth,
  currentTimezone,
}: Pick<Profile, 'birth' | 'currentTimezone'>): Promise<string> {
  const canonical = fingerprintCanonicalJson({ birth, currentTimezone });
  return digestStringAsync(CryptoDigestAlgorithm.SHA256, canonical);
}

/**
 * 지문 입력의 정규 JSON. 중첩 객체까지 키를 정렬해, 값이 같으면 문자열도 같습니다.
 * 형식이 바뀌면 모든 지문이 바뀌어 캐시가 조용히 버려지므로 시험으로 고정합니다.
 */
export function fingerprintCanonicalJson(value: unknown): string {
  return JSON.stringify(value, (_, nested: unknown) =>
    isPlainObject(nested) ? sortedByKey(nested) : nested,
  );
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const sortedByKey = (value: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)));
