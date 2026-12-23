import { QueryObserver } from '@tanstack/react-query';

import { FakeCrashReporter } from '../../support/fake-crash-reporter';
import { readFixtureFile } from '../../support/fixture-files';

import { OfflineError, ProblemError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { createAppQueryClient } from '@/core/query/query-client';
import { createSajuQueries, type SajuSource, type SajuView } from '@/core/query/saju-queries';

type Profile = components['schemas']['Profile'];

const { profile } = (readFixtureFile('member/updateProfile.json') as { body: { profile: Profile } })
  .body;
const serverError = new ProblemError({ code: 'x.y', status: 500, fieldErrors: [], traceId: '' });

const settleAll = () => new Promise((resolve) => setTimeout(resolve, 5));

/** 직접 답할 때까지 기다리는 요청. */
interface PendingRequest {
  readonly answer: (response: string) => void;
  readonly fail: (error: Error) => void;
}

function setUp({ copy = profile } = {}) {
  const state = {
    copy,
    copyError: null as Error | null,
    epoch: 0,
    storeError: null as Error | null,
    sync: () => Promise.resolve(),
  };
  const requests: PendingRequest[] = [];
  const cache = new Map<string, string>();
  const reporter = new FakeCrashReporter();
  const client = createAppQueryClient(reporter);
  const queries = createSajuQueries({
    client,
    reporter,
    syncTimezone: () => state.sync(),
    readProfile: () =>
      state.copyError ? Promise.reject(state.copyError) : Promise.resolve(state.copy),
  });
  const sourceOf = (date: string): SajuSource<string> => ({
    queryKey: ['daily', date],
    cacheKeyOf: ({ honorific }) => Promise.resolve(`${honorific}|${date}`),
    fetch: () =>
      new Promise((answer, fail) => {
        requests.push({ answer, fail });
      }),
    cached: (key) => Promise.resolve(cache.get(key) ?? null),
    store: (key, response) => {
      if (state.storeError) return Promise.reject(state.storeError);
      cache.set(key, response);
      return Promise.resolve();
    },
    epoch: () => state.epoch,
  });

  /** 화면처럼 보면서 바뀐 상태를 `상태/요청/값`으로 적습니다. */
  function watch(date: string) {
    const log: string[] = [];
    const observer = new QueryObserver(client, queries.optionsOf(sourceOf(date)));
    const close = observer.subscribe(({ status, fetchStatus, data }) => {
      const line = [status, fetchStatus, data?.response ?? '-'].join('/');
      if (log.at(-1) !== line) log.push(line);
    });
    const current = () => observer.getCurrentResult();
    return { log, close, current, view: () => current().data };
  }
  return { state, requests, cache, reporter, client, queries, sourceOf, watch };
}

const KEY = `${profile.honorific}|13`;

test('캐시를 먼저 보이고 server 응답으로 바꿔 저장합니다', async () => {
  const s = setUp();
  s.cache.set(KEY, '캐시');
  const screen = s.watch('13');
  await settleAll();
  expect(screen.view()).toEqual({
    response: '캐시',
    stale: false,
    fromCache: true,
    cacheKey: KEY,
    epoch: 0,
  });
  expect(screen.current().fetchStatus).toBe('fetching');

  s.requests[0]?.answer('응답');
  await settleAll();
  expect(screen.view()).toMatchObject({ response: '응답', stale: false, fromCache: false });
  expect(s.cache.get(KEY)).toBe('응답');
});

test('시간대를 맞춘 뒤에 요청하고, 그러면서 바뀐 사본으로는 한 번만 받습니다', async () => {
  const s = setUp();
  let finishSync: () => void = () => undefined;
  s.state.sync = () =>
    new Promise((resolve) => {
      finishSync = resolve;
    });
  const screen = s.watch('13');
  await settleAll();
  expect(s.requests).toHaveLength(0);

  s.state.copy = { ...profile, honorific: '바뀐' };
  await s.queries.profileChanged();
  finishSync();
  await settleAll();
  expect(s.requests).toHaveLength(1);
  s.requests[0]?.answer('응답');
  await settleAll();
  expect(screen.view()?.cacheKey).toBe('바뀐|13');
});

test.each([
  ['없으면', { copy: null, copyError: null }],
  ['읽지 못하면', { copy: profile, copyError: new Error('깨진 사본') }],
])('사본을 %s 캐시를 읽지도 쓰지도 않습니다', async (_, change) => {
  const s = setUp();
  Object.assign(s.state, change);
  s.cache.set(KEY, '캐시');
  const screen = s.watch('13');
  await settleAll();
  expect(screen.view()).toBeUndefined();
  s.requests[0]?.answer('응답');
  await settleAll();
  expect(screen.view()).toMatchObject({ response: '응답', cacheKey: null });
  expect([...s.cache.values()]).toEqual(['캐시']);
});

test('오프라인이면 그 날짜의 캐시만 stale로 보이고, 없으면 오류입니다', async () => {
  const s = setUp();
  s.cache.set(KEY, '캐시');
  const today = s.watch('13');
  const tomorrow = s.watch('14');
  await settleAll();
  for (const request of s.requests) request.fail(new OfflineError());
  await settleAll();
  expect(today.view()).toMatchObject({ response: '캐시', stale: true, fromCache: true });
  expect(today.current().error).toBeNull();
  expect(tomorrow.current().error).toBeInstanceOf(OfflineError);
  expect(s.reporter.errors).toEqual([]);
});

test('캐시 쓰기가 실패해도 응답을 보이고 보고합니다', async () => {
  const s = setUp();
  s.state.storeError = new Error('디스크');
  const screen = s.watch('13');
  await settleAll();
  s.requests[0]?.answer('응답');
  await settleAll();
  expect(screen.view()?.response).toBe('응답');
  expect(s.reporter.errors).toHaveLength(1);
});

test('server 오류는 스스로 다시 받지 않고, reload가 캐시를 건너뛰고 다시 받습니다', async () => {
  const s = setUp();
  const screen = s.watch('13');
  await settleAll();
  s.requests[0]?.fail(serverError);
  await settleAll();
  expect(screen.current().error).toBe(serverError);
  expect(s.requests).toHaveLength(1);

  s.cache.set(KEY, '캐시');
  const reloaded = s.queries.reload(s.sourceOf('13'));
  await settleAll();
  expect(screen.view()).toBeUndefined();
  s.requests[1]?.answer('응답');
  await reloaded;
  expect(screen.view()?.response).toBe('응답');
});

test('reload가 실패하면 이전 값을 둔 채 오류입니다. 연결이 안 돼도 캐시로 바꾸지 않습니다', async () => {
  const s = setUp();
  const screen = s.watch('13');
  await settleAll();
  s.requests[0]?.answer('응답');
  await settleAll();
  const reloaded = s.queries.reload(s.sourceOf('13'));
  await settleAll();
  s.requests[1]?.fail(new OfflineError());
  await reloaded;
  expect(screen.current().error).toBeInstanceOf(OfflineError);
  expect(screen.view()).toMatchObject({ response: '응답', stale: false });
});

test('값이 없이 받는 중에 다시 시작해도 새로 요청하고, 앞 요청의 늦은 응답은 버립니다', async () => {
  const s = setUp();
  const screen = s.watch('13');
  await settleAll();
  const restarted = s.queries.restart(() => true);
  await settleAll();
  expect(s.requests).toHaveLength(2);

  s.requests[1]?.answer('새 응답');
  await restarted;
  s.requests[0]?.answer('늦은 응답');
  await settleAll();
  expect(screen.view()?.response).toBe('새 응답');
  expect(s.cache.get(KEY)).toBe('새 응답');
  expect(s.reporter.errors).toEqual([]);
});

test('사본이 바뀌면 새 키로 다시 받습니다', async () => {
  const s = setUp();
  const screen = s.watch('13');
  await settleAll();
  s.requests[0]?.answer('응답');
  await settleAll();
  s.state.copy = { ...profile, honorific: '바뀐' };
  const changed = s.queries.profileChanged();
  await settleAll();
  s.requests[1]?.answer('새 응답');
  await changed;
  expect(screen.view()).toMatchObject({ response: '새 응답', cacheKey: '바뀐|13' });
});

test('보는 화면이 없으면 버리고, 다시 들어오면 캐시를 먼저 보인 뒤 새로 받습니다', async () => {
  const s = setUp();
  const first = s.watch('13');
  await settleAll();
  s.requests[0]?.answer('응답');
  await settleAll();
  first.close();
  await settleAll();
  expect(s.queries.viewOf(s.sourceOf('13'))).toBeUndefined();

  const second = s.watch('13');
  await settleAll();
  expect(second.view()).toMatchObject({ response: '응답', fromCache: true });
  expect(s.requests).toHaveLength(2);
});

test('같은 것을 둘이 보면 요청은 하나입니다', async () => {
  const s = setUp();
  s.watch('13');
  s.watch('13');
  await settleAll();
  expect(s.requests).toHaveLength(1);
});

describe('refreshQuietly', () => {
  async function setUpShown() {
    const s = setUp();
    const screen = s.watch('13');
    await settleAll();
    s.requests[0]?.answer('응답');
    await settleAll();
    screen.log.length = 0;
    return { ...s, screen, source: s.sourceOf('13') };
  }

  test('받는 중으로 바꾸지 않고 값과 캐시를 바꿉니다', async () => {
    const { queries, source, requests, screen, cache, state } = await setUpShown();
    state.epoch = 3;
    const refreshed = queries.refreshQuietly(source);
    await settleAll();
    requests[1]?.answer('새 응답');
    await refreshed;
    await settleAll();
    expect(screen.log).toEqual(['success/idle/새 응답']);
    expect(screen.view()?.epoch).toBe(3);
    expect(cache.get(KEY)).toBe('새 응답');
  });

  test('실패하면 값은 그대로이고 부른 쪽에만 던집니다', async () => {
    const { queries, source, requests, screen } = await setUpShown();
    const refreshed = queries.refreshQuietly(source);
    await settleAll();
    requests[1]?.fail(serverError);
    await expect(refreshed).rejects.toBe(serverError);
    await settleAll();
    expect(screen.log).toEqual([]);
  });

  test('보일 값이 없으면 다시 받고, 실패하면 던집니다', async () => {
    const s = setUp();
    s.watch('13');
    await settleAll();
    s.requests[0]?.fail(serverError);
    await settleAll();
    const refreshed = s.queries.refreshQuietly(s.sourceOf('13'));
    await settleAll();
    s.requests[1]?.fail(serverError);
    await expect(refreshed).rejects.toBe(serverError);
  });

  test.each([
    ['성공', false],
    ['실패', true],
  ])('받는 사이 다시 시작되면 받은 값을 버리고 새 요청의 결과(%s)를 따릅니다', async (_, fails) => {
    const { queries, source, requests, screen, cache } = await setUpShown();
    let isDone = false;
    const refreshed = queries.refreshQuietly(source).finally(() => {
      isDone = true;
    });
    const outcome = refreshed.then(
      () => null,
      (error: unknown) => error,
    );
    await settleAll();
    void queries.restart(() => true);
    await settleAll();
    requests[1]?.answer('버릴 응답');
    await settleAll();
    expect(isDone).toBe(false);
    expect(cache.get(KEY)).toBe('응답');

    if (fails) requests[2]?.fail(serverError);
    else requests[2]?.answer('새 응답');
    expect(await outcome).toBe(fails ? serverError : null);
    expect(screen.view()?.response).toBe(fails ? '응답' : '새 응답');
  });
});

test('예상 밖 오류는 한 번 보고하고, AppError는 보고하지 않습니다(A181 ③)', async () => {
  const s = setUp();
  s.watch('13');
  s.watch('14');
  await settleAll();
  s.requests[0]?.fail(new TypeError('예상 밖'));
  s.requests[1]?.fail(serverError);
  await settleAll();
  expect(s.reporter.errors).toEqual([{ errorType: 'TypeError' }]);
});
