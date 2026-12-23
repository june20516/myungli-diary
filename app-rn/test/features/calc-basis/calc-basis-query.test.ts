import { QueryObserver } from '@tanstack/react-query';

import { FakeCrashReporter } from '../../support/fake-crash-reporter';

import { OfflineError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';
import { createAppQueryClient } from '@/core/query/query-client';
import {
  basisInputOfDraft,
  basisInputOfProfile,
  timeBasisOptions,
} from '@/features/calc-basis/application/calc-basis-query';
import { EMPTY_DRAFT, type OnboardingDraft } from '@/features/onboarding/model/onboarding-draft';

type Schemas = components['schemas'];

const newYork: Schemas['City'] = {
  id: '5128581',
  name: 'New York City',
  country: 'US',
  countryName: 'United States',
  timezone: 'America/New_York',
  longitude: -74.006,
};
const birth: Schemas['Birth'] = {
  calendar: 'solar',
  date: { year: 1990, month: 5, day: 5 },
  isLeapMonth: false,
  time: { status: 'known', value: '08:00' },
  gender: 'female',
  timezone: 'Asia/Seoul',
  place: { status: 'not_asked' },
};
const profileOf = (change: Partial<Schemas['Profile']> = {}): Schemas['Profile'] => ({
  honorific: '하늘',
  language: 'ko',
  currentTimezone: 'Asia/Seoul',
  notification: { status: 'not_asked' },
  birth,
  ...change,
});
const draft: OnboardingDraft = {
  ...EMPTY_DRAFT,
  calendar: birth.calendar,
  date: birth.date,
  time: birth.time,
};

const SEOUL = { longitude: 127.5, correctionMinutes: -30, daylightSavingMinutes: 0 };
const NEW_YORK = { longitude: -74.006, correctionMinutes: 4, daylightSavingMinutes: 60 };

const settleAll = () => new Promise((resolve) => setTimeout(resolve, 10));

function setUp(
  input: Parameters<typeof timeBasisOptions>[1],
  lunarToSolar = jest.fn(() => Promise.resolve({ solarDate: '1955-06-15' as CalendarDate })),
) {
  const client = createAppQueryClient(new FakeCrashReporter());
  const observer = new QueryObserver(client, timeBasisOptions(lunarToSolar, input));
  return {
    lunarToSolar,
    /** 화면을 열어 본 값. */
    open: async () => {
      const close = observer.subscribe(() => undefined);
      await settleAll();
      const { data } = observer.getCurrentResult();
      close();
      return data;
    },
  };
}

describe('프로필 사본', () => {
  test('도시를 고르지 않았으면 시간대의 대표 경도입니다', async () => {
    expect(await setUp(basisInputOfProfile(profileOf())).open()).toEqual(SEOUL);
  });

  const inNewYork: Schemas['Birth'] = {
    ...birth,
    timezone: 'America/New_York',
    place: { status: 'city', cityId: newYork.id },
  };

  test('도시를 골랐으면 그 경도입니다', async () => {
    const input = basisInputOfProfile(profileOf({ birth: inNewYork, birthCity: newYork }));
    expect(await setUp(input).open()).toEqual(NEW_YORK);
  });

  test('도시를 골랐는데 도시 정보가 없는 옛 사본이면 없습니다', () => {
    expect(basisInputOfProfile(profileOf({ birth: inNewYork }))).toBeNull();
  });
});

describe('온보딩 입력', () => {
  test('한국 기기는 남은 도시를 버리고 서울 기준입니다(D29)', async () => {
    expect(await setUp(basisInputOfDraft(draft, true)).open()).toEqual(SEOUL);
    const withCity = basisInputOfDraft({ ...draft, city: newYork }, true);
    expect(await setUp(withCity).open()).toEqual(SEOUL);
  });

  test('한국 밖 기기는 고른 도시 기준이고, 고르기 전이면 없습니다', async () => {
    const withCity = basisInputOfDraft({ ...draft, city: newYork }, false);
    expect(await setUp(withCity).open()).toEqual(NEW_YORK);
    expect(basisInputOfDraft(draft, false)).toBeNull();
  });

  test('날짜나 시각을 받기 전이면 없습니다', () => {
    expect(basisInputOfDraft({ ...draft, date: null }, true)).toBeNull();
    expect(basisInputOfDraft({ ...draft, time: null }, true)).toBeNull();
  });
});

describe('음력', () => {
  const lunar = basisInputOfProfile(
    profileOf({ birth: { ...birth, calendar: 'lunar', isLeapMonth: true } }),
  );

  test('양력으로 바꾼 날짜로 계산하고, 구한 값은 다시 열어도 다시 묻지 않습니다', async () => {
    const { open, lunarToSolar } = setUp(lunar);
    const summerOf1955 = { longitude: 127.5, correctionMinutes: 0, daylightSavingMinutes: 60 };
    expect(await open()).toEqual(summerOf1955);
    expect(await open()).toEqual(summerOf1955);
    expect(lunarToSolar.mock.calls).toEqual([[birth.date, true]]);
  });

  test('바꾸지 못하면 없고, 다시 열면 다시 시도합니다(A29)', async () => {
    const lunarToSolar = jest
      .fn(() => Promise.resolve({ solarDate: '1990-05-05' as CalendarDate }))
      .mockRejectedValueOnce(new OfflineError());
    const { open } = setUp(lunar, lunarToSolar);
    expect(await open()).toBeUndefined();
    expect(await open()).toEqual(SEOUL);
  });
});

test('입력이 없으면 아무것도 하지 않습니다', async () => {
  const { open, lunarToSolar } = setUp(null);
  expect(await open()).toBeUndefined();
  expect(lunarToSolar).not.toHaveBeenCalled();
});
