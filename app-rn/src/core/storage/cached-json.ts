import type { CacheKind, CacheStore } from './cache-store';

/** 캐시한 JSON을 읽습니다. 없거나 깨졌으면 null이고, 다음 응답이 덮어써 회복합니다. */
export async function readCachedJson(
  cache: CacheStore,
  kind: CacheKind,
  key: string,
): Promise<unknown> {
  const json = await cache.read(kind, key);
  if (json === null) return null;
  try {
    return JSON.parse(json) as unknown;
  } catch {
    return null;
  }
}
