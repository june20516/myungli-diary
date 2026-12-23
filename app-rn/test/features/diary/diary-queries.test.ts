import { InfiniteQueryObserver, QueryObserver } from '@tanstack/react-query';

import { FakeCrashReporter } from '../../support/fake-crash-reporter';
import { createFakeApi, scenarioOf } from '../../support/fixture-files';

import { OfflineError, ProblemError, TimeoutError, UnexpectedError } from '@/core/api/app-error';
import {
  type CalendarDate,
  type CalendarMonth,
  FIRST_SUPPORTED_MONTH,
  LAST_SUPPORTED_MONTH,
} from '@/core/clock/calendar-date';
import { createAppQueryClient, forgetReceived } from '@/core/query/query-client';
import {
  diariesOnOptions,
  diaryDatesOptions,
  diaryPagesOptions,
} from '@/features/diary/application/diary-queries';
import {
  createDiaryRepository,
  type DiaryRepository,
} from '@/features/diary/data/diary-repository';
import { diaryStatsOptions } from '@/features/me/application/diary-stats-query';

const OCTOBER = '2026-10' as CalendarMonth;
const writtenOn = '2026-10-12' as CalendarDate;

const settleAll = () => new Promise((resolve) => setTimeout(resolve, 20));

/** member의 일기로 답합니다. `failure`가 있으면 그것을 던집니다. */
function setUp() {
  const { api, server } = createFakeApi(scenarioOf('member'));
  const reporter = new FakeCrashReporter();
  const client = createAppQueryClient(reporter);
  const network: { failure: Error | null } = { failure: null };
  const repository = createDiaryRepository(api);
  const asked: { pages: number; ranges: (readonly [string, string])[] } = { pages: 0, ranges: [] };
  const answer = <Result>(request: () => Promise<Result>) =>
    network.failure ? Promise.reject<Result>(network.failure) : request();
  const diaries: DiaryRepository = {
    ...repository,
    page: (query) => {
      asked.pages += 1;
      return answer(() => repository.page(query));
    },
    on: (date) => answer(() => repository.on(date)),
    datesBetween: (from, to) => {
      asked.ranges.push([from, to]);
      return answer(() => repository.datesBetween(from, to));
    },
  };

  /** 한 쪽에 두 편씩인 목록 화면. */
  function openList(tag: string | null = null) {
    const observer = new InfiniteQueryObserver(client, diaryPagesOptions(diaries, tag, 2));
    const close = observer.subscribe(() => undefined);
    return {
      close,
      state: () => observer.getCurrentResult(),
      loadMore: () => observer.fetchNextPage({ cancelRefetch: false }),
      dates: () =>
        observer
          .getCurrentResult()
          .data?.pages.flatMap(({ items }) => items.map(({ date }) => date)),
    };
  }
  return { api, server, asked, client, reporter, network, repository, diaries, openList };
}

describe('일기 목록', () => {
  const firstPage = ['2026-10-12', '2026-10-08'];
  const allPages = [...firstPage, '2026-10-05', '2026-10-02'];

  test('다음 쪽을 이어 붙이고, 겹쳐 불러도 같은 쪽은 한 번만 묻습니다', async () => {
    const { openList, asked } = setUp();
    const list = openList();
    await settleAll();
    expect(list.dates()).toEqual(firstPage);
    await Promise.all([list.loadMore(), list.loadMore()]);
    expect(asked.pages).toBe(2);
    expect(list.dates()).toEqual(allPages);
    expect(list.state().hasNextPage).toBe(false);
  });

  test('다음 쪽을 받지 못하면 받아 둔 쪽은 그대로이고, 다시 부를 수 있습니다', async () => {
    const { openList, network } = setUp();
    const list = openList();
    await settleAll();
    network.failure = new OfflineError();
    await list.loadMore();
    expect(list.dates()).toEqual(firstPage);
    expect(list.state()).toMatchObject({ isFetchNextPageError: true, hasNextPage: true });
    network.failure = null;
    await list.loadMore();
    expect(list.dates()).toEqual(allPages);
  });

  test('다시 받으면 보던 쪽까지 받고, 받지 못해도 받아 둔 목록이 남습니다', async () => {
    const { openList, client, network, repository } = setUp();
    const list = openList();
    await settleAll();
    await list.loadMore();
    await repository.create({ date: '2026-10-13', body: '새 일기' }, 'key');
    await client.invalidateQueries({ queryKey: ['diaries'] });
    expect(list.dates()).toEqual(['2026-10-13', ...allPages.slice(0, 3)]);

    network.failure = new OfflineError();
    await client.invalidateQueries({ queryKey: ['diaries'] });
    expect(list.dates()).toHaveLength(4);
    expect(list.state().isRefetchError).toBe(true);
  });

  test('받아 둔 것이 없으면 오류입니다', async () => {
    const { openList, network } = setUp();
    network.failure = new OfflineError();
    const list = openList();
    await settleAll();
    expect(list.state().error).toBeInstanceOf(OfflineError);
  });

  test('태그 목록은 그 태그만 묻고, 화면을 닫으면 버립니다. 모든 목록은 남습니다', async () => {
    const { openList, client } = setUp();
    const all = openList();
    const tagged = openList('clash');
    await settleAll();
    expect(tagged.dates()).toEqual(['2026-10-05']);
    all.close();
    tagged.close();
    await settleAll();
    const held = client.getQueryCache().getAll();
    expect(held.map(({ queryKey }) => queryKey)).toEqual([['diaries', 'pages', null]]);

    await forgetReceived(client);
    expect(client.getQueryCache().getAll()).toEqual([]);
  });
});

describe('그날의 일기', () => {
  test('server의 순서 그대로입니다', async () => {
    const { client, diaries, reporter, repository } = setUp();
    const list = await client.query(diariesOnOptions(diaries, writtenOn, reporter));
    expect(list).toEqual(await repository.on(writtenOn));
    expect(list.length).toBeGreaterThan(0);
  });

  const problem = new ProblemError({ status: 500, code: 'internal', fieldErrors: [], traceId: '' });
  const unexpected = new UnexpectedError('읽지 못함');
  test.each([
    ['오프라인', new OfflineError(), []],
    ['시간 초과', new TimeoutError(), []],
    ['server가 알린 실패', problem, []],
    ['예상 밖의 실패', unexpected, [unexpected]],
  ])('받지 못하면 빈 목록이고, 예상 밖일 때만 보고합니다: %s', async (_, failure, reported) => {
    const { client, diaries, reporter, network } = setUp();
    network.failure = failure;
    expect(await client.query(diariesOnOptions(diaries, writtenOn, reporter))).toEqual([]);
    expect(reporter.errors).toHaveLength(reported.length);
  });

  test('달력 도장은 server가 알린 실패도 보고하고, 연결 탓이면 보고하지 않습니다', async () => {
    for (const [failure, count] of [
      [problem, 1],
      [new OfflineError(), 0],
      [new TimeoutError(), 0],
    ] as const) {
      const { client, diaries, reporter, network } = setUp();
      network.failure = failure;
      const dates = await client.query(diaryDatesOptions(diaries, OCTOBER, reporter));
      expect(dates.size).toBe(0);
      expect(reporter.errors).toHaveLength(count);
    }
  });
});

describe('일기를 쓴 날짜(A33)', () => {
  test('보이는 격자의 날짜를 묻습니다', async () => {
    const { client, diaries, reporter, asked } = setUp();
    const dates = await client.query(diaryDatesOptions(diaries, OCTOBER, reporter));
    expect(asked.ranges).toEqual([['2026-09-27', '2026-11-07']]);
    expect(dates.has(writtenOn)).toBe(true);
    expect(dates.has('2026-10-13' as CalendarDate)).toBe(false);
  });

  test('범위 끝의 달은 지원하는 날짜만 묻습니다(D41)', async () => {
    const { client, diaries, reporter, asked } = setUp();
    for (const month of [FIRST_SUPPORTED_MONTH, LAST_SUPPORTED_MONTH]) {
      await client.query(diaryDatesOptions(diaries, month, reporter));
    }
    expect(asked.ranges[0]?.[0]).toBe('1900-01-31');
    expect(asked.ranges[1]?.[1]).toBe('2099-12-31');
  });
});

test('일기 집계는 화면을 열 때마다 묻습니다(A119)', async () => {
  const { api, client, server } = setUp();
  for (const _ of ['처음', '다시']) {
    const observer = new QueryObserver(client, diaryStatsOptions(api));
    const close = observer.subscribe(() => undefined);
    await settleAll();
    expect(observer.getCurrentResult().data?.dayKinds).toHaveLength(4);
    close();
    await settleAll();
  }
  expect(server.requestsOf('getDiaryStats')).toHaveLength(2);
});
