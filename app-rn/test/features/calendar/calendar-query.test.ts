import { QueryObserver } from '@tanstack/react-query';

import { calendarFixture, createAccountData } from '../../support/account-data';
import { jsonResponse, pathOfRequest } from '../../support/fake-server';
import { readFixtureFile } from '../../support/fixture-files';

import type { components } from '@/core/api/gen/schema';
import type { CalendarDate, CalendarMonth } from '@/core/clock/calendar-date';
import { createAppQueryClient } from '@/core/query/query-client';
import { createSajuQueries } from '@/core/query/saju-queries';
import {
  calendarDayOf,
  createCalendarMonths,
  neighborMonthsOf,
} from '@/features/calendar/application/calendar-query';
import { createCalendarRepository } from '@/features/calendar/data/calendar-repository';

type Schemas = components['schemas'];

const OCTOBER = '2026-10' as CalendarMonth;
const SEPTEMBER = '2026-09' as CalendarMonth;

const { profile } = (
  readFixtureFile('member/updateProfile.json') as { body: { profile: Schemas['Profile'] } }
).body;

const settleAll = () => new Promise((resolve) => setTimeout(resolve, 20));

/** 요청을 붙잡아 두고, 시험이 정한 열람 상태로 답합니다. */
function setUp() {
  const answers: ((access: Schemas['EvidenceAccess']) => void)[] = [];
  const data = createAccountData(
    (request) =>
      new Promise((resolve) => {
        const month = pathOfRequest(request).split('/').slice(-2).join('-') as '2026-10';
        answers.push((evidenceAccess) => {
          resolve(jsonResponse({ ...calendarFixture(month), evidenceAccess }));
        });
      }),
  );
  const client = createAppQueryClient(data.reporter);
  const months = createCalendarMonths({
    client,
    reporter: data.reporter,
    repository: createCalendarRepository(data),
    queries: createSajuQueries({
      client,
      reporter: data.reporter,
      syncTimezone: () => Promise.resolve(),
      readProfile: () => Promise.resolve(profile),
    }),
  });
  function watch(month: CalendarMonth) {
    const observer = new QueryObserver(client, months.optionsOf(month));
    let changes = 0;
    observer.subscribe(() => {
      changes += 1;
    });
    return {
      changes: () => changes,
      access: () => observer.getCurrentResult().data?.response.evidenceAccess,
      month: () => observer.getCurrentResult().data?.response.month,
    };
  }
  return { ...data, answers, months, watch };
}

test('늦게 온 다른 달의 응답이 보이는 달을 바꾸지 않습니다', async () => {
  const { answers, watch } = setUp();
  const september = watch(SEPTEMBER);
  const october = watch(OCTOBER);
  await settleAll();
  answers[1]?.('locked');
  await settleAll();
  const before = october.changes();

  answers[0]?.('locked');
  await settleAll();
  expect(september.month()).toBe(9);
  expect(october.month()).toBe(10);
  expect(october.changes()).toBe(before);
});

describe('잠긴 달 정리', () => {
  test('저장한 잠긴 달을 지우고, 잠긴 채 보이는 달을 다시 받습니다', async () => {
    const { answers, watch, months, cache } = setUp();
    const october = watch(OCTOBER);
    await settleAll();
    answers[0]?.('locked');
    await settleAll();
    expect(await cache.lockedKeys('calendar')).toHaveLength(1);

    const forgotten = months.forgetLocked();
    await settleAll();
    expect(await cache.lockedKeys('calendar')).toEqual([]);
    answers[1]?.('unlocked');
    await forgotten;
    expect(october.access()).toBe('unlocked');
  });

  test('이미 열린 달은 건드리지 않습니다', async () => {
    const { answers, watch, months, server } = setUp();
    const october = watch(OCTOBER);
    await settleAll();
    answers[0]?.('unlocked');
    await settleAll();
    const before = october.changes();
    await months.forgetLocked();
    await settleAll();
    expect(october.changes()).toBe(before);
    expect(server.requests).toHaveLength(1);
  });

  test('받는 중인 달은 새로 받고, 앞서 떠난 잠긴 응답은 늦게 와도 저장하지 않습니다', async () => {
    const { answers, watch, months, cache } = setUp();
    const october = watch(OCTOBER);
    await settleAll();
    const forgotten = months.forgetLocked();
    await settleAll();
    expect(answers).toHaveLength(2);
    answers[1]?.('unlocked');
    await forgotten;

    answers[0]?.('locked');
    await settleAll();
    expect(october.access()).toBe('unlocked');
    expect(await cache.lockedKeys('calendar')).toEqual([]);
  });

  test('지우는 사이에 도착한 잠긴 응답도 저장하지 않습니다', async () => {
    const { answers, watch, months, cache } = setUp();
    watch(OCTOBER);
    await settleAll();
    const forgotten = months.forgetLocked();
    answers[0]?.('locked');
    await settleAll();
    expect(await cache.lockedKeys('calendar')).toEqual([]);
    answers[1]?.('unlocked');
    await forgotten;
  });

  test('지우지 못하면 보고만 합니다', async () => {
    const { months, database, reporter } = setUp();
    database.execSync('DROP TABLE cached_responses');
    await months.forgetLocked();
    expect(reporter.errors).toHaveLength(1);
  });
});

test.each([
  ['2026-10', ['2026-09', '2026-11']],
  ['1900-02', ['1900-03']],
  ['2099-12', ['2099-11']],
])('%s의 앞뒤 달은 %p입니다. 달력 밖은 뺍니다(A44)', (visible, neighbors) => {
  expect(neighborMonthsOf(visible as CalendarMonth)).toEqual(neighbors);
});

test('달 응답에서 그 날을 고르고, 없으면 던집니다', () => {
  const calendar = calendarFixture('2026-10');
  expect(calendarDayOf(calendar, '2026-10-12' as CalendarDate).dayKind).toBe('gwiin_day');
  expect(() => calendarDayOf(calendar, '2026-11-01' as CalendarDate)).toThrow();
});
