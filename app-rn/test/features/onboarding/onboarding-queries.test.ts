import { QueryObserver } from '@tanstack/react-query';

import { createAccountData } from '../../support/account-data';
import { jsonResponse, problemResponse } from '../../support/fake-server';
import { createFakeApi, scenarioOf } from '../../support/fixture-files';

import type { components } from '@/core/api/gen/schema';
import { createAppQueryClient, forgetReceived } from '@/core/query/query-client';
import {
  birthHourOptions,
  lunarBirthCheckOptions,
  previewOptions,
} from '@/features/onboarding/application/onboarding-queries';
import { createBirthChecksRepository } from '@/features/onboarding/data/birth-checks-repository';
import { createCityRepository } from '@/features/onboarding/data/city-repository';
import { createPreviewRepository } from '@/features/onboarding/data/preview-repository';

type Schemas = components['schemas'];

const DATE = { year: 1990, month: 5, day: 17 };
const birthDate = { calendar: 'solar', date: DATE, isLeapMonth: true } as const;
const installationId = () => Promise.resolve('install-1');

const settleAll = () => new Promise((resolve) => setTimeout(resolve, 10));

function setUp(answer: (request: Request) => Response | Promise<Response>) {
  const data = createAccountData(answer);
  const client = createAppQueryClient(data.reporter);
  return {
    ...data,
    client,
    checks: createBirthChecksRepository({ api: data.api, installationId }),
  };
}

/** 화면을 열어 끝날 때까지 받고 닫습니다. */
async function openAndClose(observer: { subscribe: (listener: () => void) => () => void }) {
  const close = observer.subscribe(() => undefined);
  await settleAll();
  close();
}

const bodiesOf = (requests: Request[]) =>
  Promise.all(requests.map((request) => request.clone().json() as Promise<unknown>));

describe('시진 확인', () => {
  const answer: Schemas['BirthHour'] = { branch: 'in', start: '03:30', end: '05:30' };
  const input = { birthDate, time: '04:00', isKoreaRegion: true };

  test('받은 시진은 다시 열어도 묻지 않고, 로그아웃하면 버립니다', async () => {
    const { client, checks, server } = setUp(() => jsonResponse(answer));
    const options = birthHourOptions(checks, input);
    const observer = new QueryObserver(client, options);
    await openAndClose(observer);
    await openAndClose(observer);
    expect(client.getQueryData(options.queryKey)).toEqual(answer);
    expect(await bodiesOf(server.requests)).toEqual([
      // 양력이면 윤달 표시를 보내지 않습니다.
      {
        installationId: 'install-1',
        calendar: 'solar',
        date: DATE,
        isLeapMonth: false,
        time: '04:00',
      },
    ]);

    await forgetReceived(client);
    expect(client.getQueryData(options.queryKey)).toBeUndefined();
    await openAndClose(new QueryObserver(client, options));
    expect(server.requests).toHaveLength(2);
  });

  test('받지 못하면 값이 없고, 다시 열면 다시 묻습니다', async () => {
    const { client, checks, server } = setUp(() => problemResponse(429, 'rate_limited'));
    const observer = new QueryObserver(client, birthHourOptions(checks, input));
    await openAndClose(observer);
    expect(observer.getCurrentResult().data).toBeUndefined();
    await openAndClose(observer);
    expect(server.requests).toHaveLength(2);
  });

  test('한국 기기가 아니면 묻지 않습니다(D58)', async () => {
    const { client, checks, server } = setUp(() => jsonResponse(answer));
    const options = birthHourOptions(checks, { ...input, isKoreaRegion: false });
    await openAndClose(new QueryObserver(client, options));
    expect(server.requests).toEqual([]);
  });
});

describe('음력 생일 확인', () => {
  /** 1일이면 `firstDay`로, 그 밖이면 `chosen`으로 답합니다. */
  function check(options: {
    monthHasLeap: boolean;
    day?: number;
    wantsLeap?: boolean;
    chosen?: () => Response;
  }) {
    const { monthHasLeap, day = 17, wantsLeap = false } = options;
    const chosen =
      options.chosen ?? (() => jsonResponse({ solarDate: '1990-06-09', monthHasLeap }));
    const data = setUp(async (request) => {
      const { date, isLeapMonth } = (await request.clone().json()) as Schemas['LunarDateRequest'];
      return date.day === 1 && !isLeapMonth
        ? jsonResponse({ solarDate: '1990-05-24', monthHasLeap })
        : chosen();
    });
    const query = lunarBirthCheckOptions(data.checks, { ...DATE, day }, wantsLeap);
    const sent = async () =>
      ((await bodiesOf(data.server.requests)) as Schemas['LunarDateRequest'][]).map(
        ({ date, isLeapMonth }) => [date.day, isLeapMonth],
      );
    return { result: data.client.query(query), sent };
  }

  test('1일 평달로 윤달이 있는지 알고, 고른 날로 한 번 더 묻습니다', async () => {
    const { result, sent } = check({ monthHasLeap: true, wantsLeap: true });
    expect(await result).toEqual({ monthHasLeap: true, solarDate: '1990-06-09' });
    expect(await sent()).toEqual([
      [1, false],
      [17, true],
    ]);
  });

  test('1일 평달이면 한 번으로 끝납니다', async () => {
    const { result, sent } = check({ monthHasLeap: false, day: 1 });
    expect(await result).toEqual({ monthHasLeap: false, solarDate: '1990-05-24' });
    expect(await sent()).toHaveLength(1);
  });

  test('윤달을 골랐는데 그 달에 윤달이 없으면 평달로 묻습니다', async () => {
    const { result, sent } = check({ monthHasLeap: false, wantsLeap: true });
    await result;
    expect(await sent()).toEqual([
      [1, false],
      [17, false],
    ]);
  });

  test('그 달에 없는 날이면 그 오류를 값으로 줍니다', async () => {
    const { result } = check({
      monthHasLeap: true,
      day: 30,
      chosen: () => problemResponse(422, 'date.invalid'),
    });
    expect(await result).toMatchObject({ monthHasLeap: true, dayError: { code: 'date.invalid' } });
  });

  test('그 밖의 실패는 던집니다', async () => {
    const { result } = check({
      monthHasLeap: true,
      chosen: () => problemResponse(503, 'service.unavailable'),
    });
    await expect(result).rejects.toMatchObject({ code: 'service.unavailable' });
  });

  test('양력 날짜 형식이 아니면 UnexpectedError입니다', async () => {
    const { checks } = setUp(() => jsonResponse({ solarDate: '1990/5/24', monthHasLeap: false }));
    await expect(checks.lunarToSolar(DATE, false)).rejects.toMatchObject({
      name: 'UnexpectedError',
    });
  });

  test('fake 서버의 답을 읽습니다', async () => {
    const { api } = createFakeApi(scenarioOf('new-user'));
    const checks = createBirthChecksRepository({ api, installationId });
    expect(await checks.lunarToSolar(DATE, false)).toMatchObject({
      solarDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) as string,
    });
  });
});

describe('첫 풀이', () => {
  const birth: Schemas['Birth'] = {
    calendar: 'solar',
    date: DATE,
    isLeapMonth: false,
    time: { status: 'unknown' },
    gender: 'female',
    timezone: 'Asia/Seoul',
    place: { status: 'not_asked' },
  };

  test('같은 출생 입력이면 받아 둔 것을 쓰고, 바뀌면 새로 받습니다', async () => {
    const { client, api, server } = setUp(() => jsonResponse({}));
    const previews = createPreviewRepository({
      api,
      installationId,
      currentTimezone: () => 'Asia/Tokyo',
    });
    await openAndClose(new QueryObserver(client, previewOptions(previews, birth)));
    await openAndClose(new QueryObserver(client, previewOptions(previews, { ...birth })));
    expect(await bodiesOf(server.requests)).toEqual([
      { installationId: 'install-1', currentTimezone: 'Asia/Tokyo', birth },
    ]);

    const changed: Schemas['Birth'] = { ...birth, gender: 'male' };
    await openAndClose(new QueryObserver(client, previewOptions(previews, changed)));
    expect(server.requests).toHaveLength(2);
  });

  test('입력이 덜 찼으면 묻지 않습니다', async () => {
    const { client, api, server } = setUp(() => jsonResponse({}));
    const previews = createPreviewRepository({
      api,
      installationId,
      currentTimezone: () => 'Asia/Seoul',
    });
    await openAndClose(new QueryObserver(client, previewOptions(previews, null)));
    expect(server.requests).toEqual([]);
  });
});

describe('도시 검색', () => {
  const seoul = { id: '1835848', name: '서울' };
  const queryOf = (request: Request) => new URL(request.url).searchParams;

  function setUpCities() {
    const { api, server } = createAccountData((request) =>
      request.headers.get('If-None-Match') === '"v1"'
        ? new Response(null, { status: 304 })
        : new Response(JSON.stringify({ items: [seoul] }), {
            headers: { 'Content-Type': 'application/json', ETag: '"v1"' },
          }),
    );
    return { cities: createCityRepository(api), requests: server.requests };
  }

  test('같은 질의는 바뀌었는지만 묻고, 그대로면 앞서 받은 목록입니다', async () => {
    const { cities, requests } = setUpCities();
    expect(await cities.search('서울', 'ko')).toEqual([seoul]);
    expect(await cities.search(' 서울 ', 'ko')).toEqual([seoul]);
    expect(requests.map((request) => request.headers.get('If-None-Match'))).toEqual([null, '"v1"']);
  });

  test('질의나 언어가 다르면 처음부터 묻습니다', async () => {
    const { cities, requests } = setUpCities();
    await cities.search('서울', 'ko');
    await cities.search('서울', 'ja');
    await cities.search('서', 'ko');
    expect(requests.every((request) => !request.headers.has('If-None-Match'))).toBe(true);
  });

  test('앞뒤 공백을 빼고 50자까지 묻습니다. 이모지도 한 글자입니다', async () => {
    const { cities, requests } = setUpCities();
    await cities.search(`  ${'👨‍👩‍👧'.repeat(60)} `, 'ko');
    expect(requests.map((request) => queryOf(request).get('q'))).toEqual(['👨‍👩‍👧'.repeat(50)]);
  });

  test('비었으면 묻지 않습니다', async () => {
    const { cities, requests } = setUpCities();
    expect(await cities.search('  ', 'ko')).toEqual([]);
    expect(requests).toEqual([]);
  });
});
