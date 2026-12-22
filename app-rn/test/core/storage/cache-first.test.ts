import { FakeCrashReporter } from '../../support/fake-crash-reporter';

import { OfflineError, ProblemError, TimeoutError } from '@/core/api/app-error';
import { loadCacheFirst, writeCacheOrReport } from '@/core/storage/cache-first';

let reporter: FakeCrashReporter;

beforeEach(() => {
  reporter = new FakeCrashReporter();
});

const failWith = (error: Error) => () => Promise.reject(error);

test('캐시를 먼저 알리고 server 값으로 바꾸며 새 값을 씁니다', async () => {
  const events: string[] = [];

  const result = await loadCacheFirst({
    reporter,
    readCache: () => Promise.resolve('cached'),
    onCached: (value) => events.push(`shown ${value}`),
    fetch: () => {
      events.push('fetch');
      return Promise.resolve('fresh');
    },
    writeCache: (value) => events.push(`write ${value}`),
  });

  expect(events).toEqual(['shown cached', 'fetch', 'write fresh']);
  expect(result).toEqual({ value: 'fresh', stale: false });
});

test.each([
  ['캐시가 없으면', { readCache: () => Promise.resolve(null) }],
  ['readCache가 없으면', {}],
])('%s 알리지 않고 server 값을 돌려줍니다', async (_, options) => {
  const onCached = jest.fn();

  const result = await loadCacheFirst<string>({
    reporter,
    onCached,
    fetch: () => Promise.resolve('fresh'),
    ...options,
  });

  expect(onCached).not.toHaveBeenCalled();
  expect(result).toEqual({ value: 'fresh', stale: false });
});

test.each([new OfflineError(), new TimeoutError()])(
  '$name이고 캐시가 있으면 stale 캐시이고 쓰지 않습니다',
  async (error) => {
    const writeCache = jest.fn();

    const result = await loadCacheFirst<string>({
      reporter,
      readCache: () => Promise.resolve('cached'),
      fetch: failWith(error),
      writeCache,
    });

    expect(result).toEqual({ value: 'cached', stale: true });
    expect(writeCache).not.toHaveBeenCalled();
  },
);

test('연결 오류여도 캐시가 없으면 그 오류를 던집니다', async () => {
  const error = new OfflineError();

  await expect(
    loadCacheFirst({ reporter, readCache: () => Promise.resolve(null), fetch: failWith(error) }),
  ).rejects.toBe(error);
});

test('server가 오류로 답하면 캐시가 있어도 그 오류를 던집니다', async () => {
  const problem = new ProblemError({
    code: 'service.unavailable',
    status: 503,
    fieldErrors: [],
    traceId: 't',
  });

  await expect(
    loadCacheFirst({
      reporter,
      readCache: () => Promise.resolve('cached'),
      fetch: failWith(problem),
    }),
  ).rejects.toBe(problem);
});

test('캐시 쓰기가 실패해도 받은 값을 돌려주고 오류의 요약만 보고합니다', async () => {
  const result = await loadCacheFirst({
    reporter,
    fetch: () => Promise.resolve('fresh'),
    writeCache: failWith(new RangeError('일기 본문이 들었을 수 있는 message')),
  });

  expect(result).toEqual({ value: 'fresh', stale: false });
  expect(reporter.errors).toEqual([{ errorType: 'RangeError' }]);
});

test('writeCacheOrReport는 바로 던진 오류도 삼키고 보고합니다', async () => {
  await writeCacheOrReport(() => {
    throw new Error('x');
  }, reporter);
  await writeCacheOrReport(() => undefined, reporter);

  expect(reporter.errors).toHaveLength(1);
});
