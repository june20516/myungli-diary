// 계약 JSON을 읽을 때 모양을 확인하는 도우미. 모양이 다르면 어느 경로인지 적어 throw합니다.
export type Json = null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json };

export function asObject(value: Json | undefined, path: string): { readonly [key: string]: Json } {
  if (value === null || typeof value !== "object" || Array.isArray(value)) throw new Error(`${path}: 객체가 아님`);
  return value as { readonly [key: string]: Json };
}

export function asArray(value: Json | undefined, path: string): readonly Json[] {
  if (!Array.isArray(value)) throw new Error(`${path}: 배열이 아님`);
  return value;
}

export function asString(value: Json | undefined, path: string): string {
  if (typeof value !== "string" || value.length === 0) throw new Error(`${path}: 빈 문자열이거나 문자열이 아님`);
  return value;
}

export function asNumber(value: Json | undefined, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`${path}: 숫자가 아님`);
  return value;
}

/** 키 목록이 정확히 keys인 문자열 사전. */
export function asStringRecord<K extends string>(value: Json | undefined, keys: readonly K[], path: string): Readonly<Record<K, string>> {
  const object = asObject(value, path);
  const actual = Object.keys(object).sort();
  const expected = [...keys].sort();
  if (actual.join() !== expected.join()) throw new Error(`${path}: 키 ${actual.join(",")}, 기대 ${expected.join(",")}`);
  return Object.fromEntries(keys.map((key) => [key, asString(object[key], `${path}.${key}`)])) as Record<K, string>;
}
