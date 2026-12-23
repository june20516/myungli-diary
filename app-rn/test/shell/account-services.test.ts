import { QueryObserver } from '@tanstack/react-query';

import { chartFixture, createAccountData, dailyFixture } from '../support/account-data';
import { FakePush } from '../support/fake-push';
import { jsonResponse, pathOfRequest, problemResponse } from '../support/fake-server';
import { readFixtureFile } from '../support/fixture-files';

import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';
import { createAppQueryClient } from '@/core/query/query-client';
import type { ThisDevice } from '@/features/device/application/this-device';
import { createAccountServices } from '@/shell/account-services';

type Schemas = components['schemas'];
type Access = Schemas['EvidenceAccess'];

const HOUR = 60 * 60 * 1000;
const TODAY = '2026-10-13' as CalendarDate;
const CHART = '/v1/chart';
const DAILY = `/v1/daily/${TODAY}`;
const { profile } = (
  readFixtureFile('member/updateProfile.json') as { body: { profile: Schemas['Profile'] } }
).body;

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});
const settle = (ms = 50) => jest.advanceTimersByTimeAsync(ms);

/** 오늘과 나의 사주를 보는 화면이 있는 계정. 권한은 한 시간 뒤에 끝납니다. */
async function openAccount(first: Access) {
  const answer = { access: first, isFailing: false };
  const data = createAccountData((request) => {
    if (answer.isFailing) return problemResponse(503, 'internal');
    const evidenceAccess = answer.access;
    switch (pathOfRequest(request)) {
      case CHART:
        return jsonResponse({ ...chartFixture(), evidenceAccess });
      case DAILY:
        return jsonResponse({ ...dailyFixture(), evidenceAccess });
      default:
        return jsonResponse({ profile });
    }
  });
  const client = createAppQueryClient(data.reporter);
  const expiresAt = new Date(Date.now() + HOUR).toISOString();
  let me = {
    accountId: 'account-1',
    insight: { active: true, source: 'rewarded_ad', expiresAt },
  } as unknown as Schemas['Me'] | null;
  const listeners = new Set<() => void>();
  const account = createAccountServices({
    ...{ ...data, client, accountId: 'account-1' },
    clock: { now: () => new Date(), advances: true },
    deviceTimezone: () => null,
    isReady: () => false,
    push: new FakePush(),
    thisDevice: {} as unknown as ThisDevice,
    signOut: () => Promise.resolve(),
    me: {
      read: () => me,
      subscribe: (onChange) => {
        listeners.add(onChange);
        return () => listeners.delete(onChange);
      },
    },
  });
  await account.profile.update({});
  const daily = new QueryObserver(client, account.saju.optionsOf(account.today.sourceOf(TODAY)));
  const chart = new QueryObserver(client, account.saju.optionsOf(account.chart.sourceOf(2026)));
  const stops = [daily, chart].map((observer) => observer.subscribe(() => undefined));
  await settle();
  return {
    ...{ ...data, account, answer },
    received: () => ({ daily: data.server.count(DAILY), chart: data.server.count(CHART) }),
    shown: () => ({
      daily: daily.getCurrentResult().data?.response.evidenceAccess,
      chart: chart.getCurrentResult().data?.response.evidenceAccess,
    }),
    leaveScreens: () => {
      for (const stop of stops) stop();
    },
    signOut: () => {
      me = null;
      for (const listener of listeners) listener();
    },
  };
}

describe('권한이 끝나면(D132)', () => {
  test('열린 오늘 응답과 나의 사주를 한 번씩 다시 받아 잠급니다', async () => {
    const { answer, received, shown } = await openAccount('unlocked');
    expect(received()).toEqual({ daily: 1, chart: 1 });
    answer.access = 'locked';
    await settle(HOUR);
    expect(received()).toEqual({ daily: 2, chart: 2 });
    expect(shown()).toEqual({ daily: 'locked', chart: 'locked' });
  });

  test('이미 잠겨 있으면 다시 받지 않습니다', async () => {
    const { received } = await openAccount('locked');
    await settle(HOUR);
    expect(received()).toEqual({ daily: 1, chart: 1 });
  });

  test('로그아웃해서 없어진 권한이면 다시 받지 않습니다', async () => {
    const { received, signOut } = await openAccount('unlocked');
    signOut();
    await settle(HOUR);
    expect(received()).toEqual({ daily: 1, chart: 1 });
  });

  test('받지 못하면 보이던 값을 두고 보고하지 않습니다', async () => {
    const { answer, shown, reporter } = await openAccount('unlocked');
    answer.isFailing = true;
    await settle(HOUR);
    expect(shown()).toEqual({ daily: 'unlocked', chart: 'unlocked' });
    expect(reporter.errors).toEqual([]);
  });

  test('보는 화면이 없는 오늘 응답은 버려, 다음에 열 때 받게 합니다', async () => {
    const { account, received, leaveScreens } = await openAccount('unlocked');
    leaveScreens();
    await settle(HOUR);
    expect(received()).toEqual({ daily: 1, chart: 1 });
    expect(account.saju.viewOf(account.today.sourceOf(TODAY))).toBeUndefined();
  });
});

test('근거 하나가 열리면 잠긴 채 받아 둔 응답을 다시 받고, 저장한 잠긴 응답을 지웁니다(A32, A56)', async () => {
  const { account, answer, cache, received, shown, reporter } = await openAccount('locked');
  await cache.write('calendar', 'month', '{}', { access: 'locked' });
  answer.access = 'unlocked';
  await account.unlockOthers();
  expect(shown()).toEqual({ daily: 'unlocked', chart: 'unlocked' });
  await expect(cache.lockedKeys('calendar')).resolves.toEqual([]);
  await expect(cache.lockedKeys('chart')).resolves.toEqual([]);

  // 모두 열렸으면 다시 불러도 받지 않습니다.
  await account.unlockOthers();
  expect(received()).toEqual({ daily: 2, chart: 2 });
  expect(reporter.errors).toEqual([]);
});
