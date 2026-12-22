import { openTestDatabase } from '../../support/node-database';

import {
  type CacheStore,
  calendarKey,
  chartKey,
  createCacheStore,
  dailyKey,
} from '@/core/storage/cache-store';

let store: CacheStore;
let other: CacheStore;

beforeEach(() => {
  const database = openTestDatabase();
  store = createCacheStore(database, 'a');
  other = createCacheStore(database, 'b');
});

const calendar = (fingerprint: string, month = 10) =>
  calendarKey({ fingerprint, language: 'ko', year: 2026, month });
const chart = chartKey({ fingerprint: 'A', language: 'ko', year: 2026 });
const daily = dailyKey({ fingerprint: 'A', language: 'ko', date: '2026-10-13' });

const unlocked = { access: 'unlocked' } as const;
const locked = { access: 'locked' } as const;

test('쓴 값을 읽고, 같은 키에 쓰면 덮어씁니다', async () => {
  await store.write('calendar', calendar('A'), '{"v":1}', unlocked);
  await store.write('calendar', calendar('A'), '{"v":2}', unlocked);

  expect(await store.read('calendar', calendar('A'))).toBe('{"v":2}');
  expect(await store.read('chart', calendar('A'))).toBeNull();
});

test('키는 월을 두 자리로 맞추고 연도 단위와 날짜 단위를 구분합니다', () => {
  expect(calendar('A', 3)).toBe('A|ko|2026-03');
  expect(chart).toBe('A|ko|2026');
  expect(daily).toBe('A|ko|2026-10-13');
});

test('dropFingerprint는 이 계정에서 그 사주의 모든 종류를 지웁니다', async () => {
  await store.write('calendar', calendar('A'), '{}', unlocked);
  await store.write('daily', daily, '{}', unlocked);
  await store.write('calendar', calendar('B'), '{}', unlocked);
  await other.write('calendar', calendar('A'), '{}', unlocked);

  await store.dropFingerprint('A');

  expect(await store.read('calendar', calendar('A'))).toBeNull();
  expect(await store.read('daily', daily)).toBeNull();
  expect(await store.read('calendar', calendar('B'))).toBe('{}');
  expect(await other.read('calendar', calendar('A'))).toBe('{}');
});

describe('observeRulesetVersion', () => {
  test('처음은 false, 같은 값도 false, 다른 값은 true입니다', () => {
    expect(store.observeRulesetVersion('2026.10.1')).toBe(false);
    expect(store.observeRulesetVersion('2026.10.1')).toBe(false);
    expect(store.observeRulesetVersion('2026.11.0')).toBe(true);
    expect(store.observeRulesetVersion('2026.11.0')).toBe(false);
  });

  test('바뀌면 모든 계정의 달력과 나의 사주를 지우고 오늘과 용어집은 남깁니다', async () => {
    store.observeRulesetVersion('2026.10.1');
    await store.write('calendar', calendar('A'), '{}', unlocked);
    await store.write('chart', chart, '{}', unlocked);
    await store.write('daily', daily, '{}', unlocked);
    await store.write('glossary', 'ko', '{}', unlocked);
    await other.write('calendar', calendar('A'), '{}', unlocked);

    expect(other.observeRulesetVersion('2026.11.0')).toBe(true);

    expect(await store.read('calendar', calendar('A'))).toBeNull();
    expect(await store.read('chart', chart)).toBeNull();
    expect(await other.read('calendar', calendar('A'))).toBeNull();
    expect(await store.read('daily', daily)).toBe('{}');
    expect(await store.read('glossary', 'ko')).toBe('{}');
  });
});

describe('lockedKeys', () => {
  test('locked로 쓴 이 계정의 키만 나옵니다', async () => {
    await store.write('calendar', calendar('A'), '{}', locked);
    await store.write('calendar', calendar('A', 11), '{}', unlocked);
    await store.write('chart', 'chart-locked', '{}', locked);

    expect(await store.lockedKeys('calendar')).toEqual([calendar('A')]);
    expect(await store.lockedKeys('chart')).toEqual(['chart-locked']);
    expect(await store.lockedKeys('daily')).toEqual([]);
    expect(await other.lockedKeys('calendar')).toEqual([]);
  });

  test('잠금이 풀린 값으로 다시 쓰면 빠집니다', async () => {
    await store.write('calendar', calendar('A'), '{}', locked);
    await store.write('calendar', calendar('A'), '{}', unlocked);

    expect(await store.lockedKeys('calendar')).toEqual([]);
  });
});

describe('remove', () => {
  test('이 계정의 그 종류에서 고른 키만 지웁니다', async () => {
    await store.write('calendar', calendar('A'), '{}', locked);
    await store.write('calendar', calendar('A', 11), '{}', locked);
    await store.write('chart', calendar('A'), '{}', locked);
    await other.write('calendar', calendar('A'), '{}', locked);

    await store.remove('calendar', [calendar('A')]);

    expect(await store.read('calendar', calendar('A'))).toBeNull();
    expect(await store.read('calendar', calendar('A', 11))).toBe('{}');
    expect(await store.read('chart', calendar('A'))).toBe('{}');
    expect(await other.read('calendar', calendar('A'))).toBe('{}');
  });

  test('빈 목록을 주면 아무것도 지우지 않습니다', async () => {
    await store.write('calendar', calendar('A'), '{}', unlocked);

    await store.remove('calendar', []);

    expect(await store.read('calendar', calendar('A'))).toBe('{}');
  });
});

test('계정 a가 쓴 캐시는 계정 b에서 읽히지 않습니다', async () => {
  await store.write('calendar', calendar('A'), '{}', unlocked);

  expect(await other.read('calendar', calendar('A'))).toBeNull();
});
