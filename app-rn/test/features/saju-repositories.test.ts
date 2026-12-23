import {
  calendarFixture,
  chartFixture,
  createAccountData,
  dailyFixture,
} from '../support/account-data';
import { jsonResponse, pathOfRequest } from '../support/fake-server';
import { openTestDatabase } from '../support/node-database';

import { OfflineError } from '@/core/api/app-error';
import type { CalendarDate, CalendarMonth } from '@/core/clock/calendar-date';
import { prepareDatabase } from '@/core/storage/app-database';
import {
  createCalendarRepository,
  isCalendarOutOfRange,
} from '@/features/calendar/data/calendar-repository';
import { createChartRepository } from '@/features/me/data/chart-repository';
import { createDailyRepository, likedReactionOf } from '@/features/today/data/daily-repository';

const DATE = '2026-10-13' as CalendarDate;
const MONTH = '2026-10' as CalendarMonth;
const KEY = 'fingerprint|ko|x';

/** 저장소 셋은 캐시 규칙이 같습니다. */
const KINDS = {
  daily: {
    path: '/v1/daily/2026-10-13',
    body: dailyFixture,
    open: (data: ReturnType<typeof createAccountData>) => {
      const repository = createDailyRepository(data);
      return { ...repository, fetch: () => repository.fetch(DATE) };
    },
  },
  calendar: {
    path: '/v1/calendar/2026/10',
    body: () => calendarFixture('2026-10'),
    open: (data: ReturnType<typeof createAccountData>) => {
      const repository = createCalendarRepository(data);
      return { ...repository, fetch: () => repository.fetch(MONTH) };
    },
  },
  chart: {
    path: '/v1/chart',
    body: chartFixture,
    open: (data: ReturnType<typeof createAccountData>) => createChartRepository(data),
  },
};

describe.each(['daily', 'calendar', 'chart'] as const)('%s 저장소', (kind) => {
  const { path, body, open } = KINDS[kind];

  function setUp(change: object = {}, database = openTestDatabase()) {
    const state = { offline: false, change };
    const data = createAccountData(() => {
      if (state.offline) throw new OfflineError();
      return jsonResponse({ ...body(), ...state.change });
    }, database);
    // 셋의 응답 타입이 달라, 시험에서는 함께 쓰는 모양으로만 봅니다.
    const repository = open(data) as {
      fetch: () => Promise<object>;
      cached: (key: string) => Promise<object | null>;
      store: (key: string, response: object) => Promise<void>;
    };
    return { ...data, state, repository };
  }

  test('fetch는 매번 server에 묻고, 연결이 안 되면 OfflineError이며 쓰지 않습니다', async () => {
    const s = setUp();
    expect(await s.repository.fetch()).toEqual(body());
    await s.repository.fetch();
    expect(s.server.requests.map(pathOfRequest)).toEqual([path, path]);

    s.state.offline = true;
    await expect(s.repository.fetch()).rejects.toThrow(OfflineError);
    expect(await s.repository.cached(KEY)).toBeNull();
  });

  test('store한 응답을 그 키로만 돌려주고 잠긴 것으로 적습니다', async () => {
    const s = setUp();
    await s.repository.store(KEY, body());
    expect(await s.repository.cached(KEY)).toEqual(body());
    expect(await s.repository.cached('fingerprint|en|x')).toBeNull();
    expect(await s.cache.lockedKeys(kind)).toEqual([KEY]);
  });

  test('열린 응답은 잠긴 목록에 들지 않습니다', async () => {
    const s = setUp({ evidenceAccess: 'unlocked' });
    await s.repository.store(KEY, await s.repository.fetch());
    expect(await s.cache.lockedKeys(kind)).toEqual([]);
    expect(await s.repository.cached(KEY)).toMatchObject({ evidenceAccess: 'unlocked' });
  });

  test('깨진 캐시는 없는 것으로 봅니다', async () => {
    const s = setUp();
    await s.cache.write(kind, KEY, '{"date": 1', { access: 'locked' });
    expect(await s.repository.cached(KEY)).toBeNull();
  });

  test('옛 계약으로 저장한, 필드가 빠진 캐시는 앱을 열 때 버려집니다(AQ7-R3)', async () => {
    const database = openTestDatabase();
    const { rulesetVersion } = body();
    await setUp({}, database).repository.store(KEY, { rulesetVersion, evidenceAccess: 'locked' });
    prepareDatabase(database, 'new-contract');
    expect(await setUp({}, database).repository.cached(KEY)).toBeNull();
  });

  test('규칙 버전이 바뀐 응답을 받으면 옛 사주 캐시를 지우고, 방금 받은 것은 남깁니다', async () => {
    const s = setUp({ rulesetVersion: 'r1' });
    s.cache.observeRulesetVersion('r0');
    await s.cache.write('chart', 'old', '{}', { access: 'locked' });
    await s.cache.write('calendar', 'old', '{}', { access: 'locked' });

    await s.repository.store(KEY, await s.repository.fetch());

    expect(await s.cache.read('chart', 'old')).toBeNull();
    expect(await s.cache.read('calendar', 'old')).toBeNull();
    expect(await s.repository.cached(KEY)).not.toBeNull();
    expect(s.cache.observeRulesetVersion('r1')).toBe(false);
  });

  test('규칙 버전을 적지 못해도 응답을 돌려주고 보고합니다', async () => {
    const s = setUp();
    s.database.execSync(
      "CREATE TRIGGER fail BEFORE INSERT ON device_flags BEGIN SELECT RAISE(ABORT, 'x'); END",
    );
    expect(await s.repository.fetch()).toEqual(body());
    expect(s.reporter.errors).toHaveLength(1);
  });
});

test.each([
  ['calendar', createCalendarRepository],
  ['chart', createChartRepository],
] as const)('%s의 dropLocked는 그 종류의 잠긴 캐시만 지웁니다', async (kind, create) => {
  const data = createAccountData(() => jsonResponse({}));
  const other = kind === 'chart' ? 'calendar' : 'chart';
  await data.cache.write(kind, 'locked', '{}', { access: 'locked' });
  await data.cache.write(kind, 'unlocked', '{}', { access: 'unlocked' });
  await data.cache.write(other, 'locked', '{}', { access: 'locked' });

  await create(data).dropLocked();

  expect(await data.cache.read(kind, 'locked')).toBeNull();
  expect(await data.cache.read(kind, 'unlocked')).toBe('{}');
  expect(await data.cache.lockedKeys(other)).toEqual(['locked']);
});

test('달력 밖 달(1900-01)은 묻지 않고 범위 밖 오류로 끝냅니다(A44, #248)', async () => {
  const data = createAccountData(() => jsonResponse({}));
  const request = createCalendarRepository(data).fetch('1900-01' as CalendarMonth);
  await expect(request).rejects.toMatchObject({ code: 'date.out_of_range', status: 422 });
  expect(isCalendarOutOfRange(await request.catch((error: unknown) => error))).toBe(true);
  expect(data.server.requests).toEqual([]);
});

describe('반응', () => {
  const HEAD = 'daily.fortune.head';

  function setUp() {
    const data = createAccountData(() => new Response(null, { status: 204 }));
    return { ...data, repository: createDailyRepository(data) };
  }

  test('남기면 PUT, 지우면 DELETE를 보냅니다', async () => {
    const { repository, server } = setUp();
    await repository.setReaction(DATE, HEAD, true);
    await repository.setReaction(DATE, HEAD, false);

    const path = `/v1/daily/2026-10-13/slots/${HEAD}/reaction`;
    expect(server.requests.map((request) => [request.method, pathOfRequest(request)])).toEqual([
      ['PUT', path],
      ['DELETE', path],
    ]);
    expect(await server.requests[0]?.json()).toEqual({ reaction: 'like' });
  });

  test.each([HEAD, 'daily.color'])('캐시에서 %s의 반응만 바꿉니다', async (slot) => {
    const { repository, cache } = setUp();
    const other = slot === HEAD ? 'daily.color' : HEAD;
    await repository.store(KEY, dailyFixture());
    const read = async () => (await repository.cached(KEY)) ?? dailyFixture();

    await repository.patchCachedReaction(KEY, slot, true);
    expect(likedReactionOf(await read(), slot)).toBe(true);
    expect(likedReactionOf(await read(), other)).toBe(false);
    expect(await cache.lockedKeys('daily')).toEqual([KEY]);

    await repository.patchCachedReaction(KEY, slot, false);
    expect(await read()).toEqual(dailyFixture());
  });

  test('캐시가 없거나 깨졌으면 그대로 둡니다', async () => {
    const { repository, cache } = setUp();
    await repository.patchCachedReaction(KEY, HEAD, true);
    expect(await cache.read('daily', KEY)).toBeNull();

    await cache.write('daily', KEY, '{"date": 1', { access: 'locked' });
    await repository.patchCachedReaction(KEY, HEAD, true);
    expect(await cache.read('daily', KEY)).toBe('{"date": 1');
  });

  test('응답에 없는 슬롯은 null입니다', () => {
    expect(likedReactionOf(dailyFixture(), 'daily.unknown')).toBeNull();
  });
});
