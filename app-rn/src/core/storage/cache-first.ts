import { OfflineError, TimeoutError } from '../api/app-error';
import { type CrashReporter, crashSummaryOf } from '../platform/crash-reporter';

/** `stale`이면 server 응답을 받지 못해 캐시를 보이는 중입니다. */
export interface CacheFirstResult<T> {
  readonly value: T;
  readonly stale: boolean;
}

/**
 * 캐시로 대신할 오류인지. 연결이 안 되거나 시간이 초과됐을 때만입니다.
 * server가 오류로 답한 것(`ProblemError`)은 캐시로 가리지 않고 그대로 알립니다.
 */
export const isConnectivityError = (error: unknown): boolean =>
  error instanceof OfflineError || error instanceof TimeoutError;

/**
 * 캐시를 씁니다. 실패해도 던지지 않고 요약만 보고합니다.
 * 캐시는 다음 표시를 빠르게 하려는 것이라, 쓰지 못해도 받은 응답은 그대로 보이고 다음 응답이 다시 씁니다.
 */
export async function writeCacheOrReport(
  write: () => unknown,
  reporter: CrashReporter,
): Promise<void> {
  try {
    await write();
  } catch (error) {
    reporter.record(crashSummaryOf(error), error instanceof Error ? error.stack : undefined);
  }
}

/**
 * 캐시를 먼저 알리고 server 응답으로 바꿉니다. 연결이 안 되면 캐시를 `stale`로 돌려줍니다.
 *
 * 1. `readCache`가 값을 주면 `onCached`로 먼저 알립니다. `readCache`가 없으면 캐시를 보지 않습니다.
 * 2. `fetch`가 성공하면 `writeCache`로 쓰고 받은 값을 돌려줍니다.
 * 3. `fetch`가 연결 오류로 실패하고 캐시가 있으면 캐시를 돌려줍니다. 그 밖의 실패는 그대로 던집니다.
 */
export async function loadCacheFirst<T>(options: {
  fetch: () => Promise<T>;
  reporter: CrashReporter;
  readCache?: () => Promise<T | null>;
  writeCache?: (fresh: T) => unknown;
  onCached?: (cached: T) => void;
}): Promise<CacheFirstResult<T>> {
  const { fetch, reporter, readCache, writeCache, onCached } = options;
  const cached = (await readCache?.()) ?? null;
  if (cached !== null) onCached?.(cached);

  let fresh: T;
  try {
    fresh = await fetch();
  } catch (error) {
    if (cached !== null && isConnectivityError(error)) return { value: cached, stale: true };
    throw error;
  }
  if (writeCache) await writeCacheOrReport(() => writeCache(fresh), reporter);
  return { value: fresh, stale: false };
}
