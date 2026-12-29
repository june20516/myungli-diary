import { createAccountData, dailyFixture } from '../../support/account-data';
import { problemResponse } from '../../support/fake-server';

import { OfflineError, ProblemError, UnexpectedError } from '@/core/api/app-error';
import type { CalendarDate } from '@/core/clock/calendar-date';
import type { SajuView } from '@/core/query/saju-queries';
import { createReactions, isLiked } from '@/features/today/application/reactions';
import { createDailyRepository } from '@/features/today/data/daily-repository';

const TODAY = '2026-10-13' as CalendarDate;
const TOMORROW = '2026-10-14' as CalendarDate;
const DAY_BEFORE = '2026-10-11' as CalendarDate;
const CACHE_KEY = 'fingerprint|ko|2026-10-13';

type Daily = ReturnType<typeof dailyFixture>;

const noContent = () => new Response(null, { status: 204 });

function dailyWith(liked: boolean): Daily {
  const daily = dailyFixture();
  if (liked) daily.fortune.head.reaction = 'like';
  else delete daily.fortune.head.reaction;
  return daily;
}

/** 오늘 응답을 받아 캐시에 두고 보는 중인 상태. */
async function openToday({
  liked = false,
  answer = noContent,
  cacheKeyOf = () => CACHE_KEY,
}: {
  liked?: boolean;
  answer?: (request: Request) => Response | Promise<Response>;
  cacheKeyOf?: () => string;
} = {}) {
  const data = createAccountData(answer);
  const repository = createDailyRepository(data);
  const reactions = createReactions({ repository, cacheKeyOf, reporter: data.reporter });
  const daily = dailyWith(liked);
  const { head } = daily.fortune;
  await repository.store(CACHE_KEY, daily);

  const received = (change: Partial<SajuView<Daily>> = {}, date = TODAY) => {
    reactions.received(date, {
      ...{ response: dailyWith(liked), stale: false, fromCache: false },
      ...{ cacheKey: CACHE_KEY, epoch: reactions.epoch(), ...change },
    });
  };
  received();
  return {
    ...{ reactions, received, repository, reporter: data.reporter },
    press: (date = TODAY) => reactions.toggle(date, head),
    isLiked: () => isLiked(reactions.store.getState(), TODAY, head),
    pressedDates: () => Object.keys(reactions.store.getState()).map((key) => key.split('/')[0]),
    methods: () => data.server.requests.map(({ method }) => method),
    cachedReaction: async () => (await repository.cached(CACHE_KEY))?.fortune.head.reaction,
  };
}

/** 부를 때마다 한 요청을 끝낼 수 있게 붙잡는 server. */
function holding() {
  const waiting: ((response: Response) => void)[] = [];
  return {
    answer: () => new Promise<Response>((resolve) => waiting.push(resolve)),
    async release(response = noContent()) {
      await flush();
      waiting.shift()?.(response);
      await flush();
    },
  };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const notFound = () => problemResponse(404, 'reaction.not_found');

test('누르면 바로 켜지고 PUT 한 번, 성공하면 캐시도 고칩니다', async () => {
  const today = await openToday();
  const done = today.press();
  expect(today.isLiked()).toBe(true);
  await done;
  expect(today.methods()).toEqual(['PUT']);
  expect(await today.cachedReaction()).toBe('like');
});

test('켜진 것을 누르면 DELETE이고 캐시의 반응도 지웁니다', async () => {
  const today = await openToday({ liked: true });
  await today.press();
  expect(today.isLiked()).toBe(false);
  expect(today.methods()).toEqual(['DELETE']);
  expect(await today.cachedReaction()).toBeUndefined();
});

test.each([
  ['켜기', false],
  ['끄기', true],
])('%s가 실패하면 되돌리고 알립니다', async (_, liked) => {
  const today = await openToday({ liked, answer: notFound });
  await expect(today.press()).rejects.toBeInstanceOf(ProblemError);
  expect(today.isLiked()).toBe(liked);
  expect(await today.cachedReaction()).toBe(liked ? 'like' : undefined);
  expect(today.reporter.errors).toEqual([]);
});

test('API 밖의 예외도 되돌리고, 보고한 뒤 UnexpectedError로 알립니다', async () => {
  const today = await openToday();
  today.repository.setReaction = () => Promise.reject(new Error('server에 닿기 전'));
  const reactions = createReactions({
    repository: today.repository,
    cacheKeyOf: () => CACHE_KEY,
    reporter: today.reporter,
  });
  const { head } = dailyWith(false).fortune;
  await expect(reactions.toggle(TODAY, head)).rejects.toBeInstanceOf(UnexpectedError);
  expect(isLiked(reactions.store.getState(), TODAY, head)).toBe(false);
  expect(today.reporter.errors).toHaveLength(1);
});

test('요청 중 두 번 더 누르면(켬, 끔, 켬) 더 보내지 않습니다', async () => {
  const server = holding();
  const today = await openToday({ answer: server.answer });
  const first = today.press();
  await today.press();
  expect(today.isLiked()).toBe(false);
  await today.press();
  expect(today.isLiked()).toBe(true);
  await server.release();
  await first;
  expect(today.methods()).toEqual(['PUT']);
  expect(await today.cachedReaction()).toBe('like');
});

test('요청 중 한 번 더 누르면 끝난 뒤 DELETE를 보냅니다', async () => {
  const server = holding();
  const today = await openToday({ answer: server.answer });
  const first = today.press();
  await today.press();
  await server.release();
  await server.release();
  await first;
  expect(today.methods()).toEqual(['PUT', 'DELETE']);
  expect(today.isLiked()).toBe(false);
  expect(await today.cachedReaction()).toBeUndefined();
});

test('요청 중 더 눌러도 실패하면 누르기 전으로 돌아갑니다', async () => {
  const server = holding();
  const today = await openToday({ answer: server.answer });
  const first = today.press();
  await today.press();
  await today.press();
  await Promise.all([
    expect(first).rejects.toBeInstanceOf(ProblemError),
    server.release(notFound()),
  ]);
  expect(today.isLiked()).toBe(false);
  expect(today.methods()).toEqual(['PUT']);
});

test('자정에는 막 떠난 날짜의 것만 버립니다', async () => {
  const today = await openToday();
  await today.press();
  await today.press(DAY_BEFORE);
  today.received({}, TOMORROW);
  expect(today.pressedDates()).toEqual([DAY_BEFORE]);
});

test.each([
  ['성공', noContent],
  ['실패', notFound],
])('자정에 요청 중이던 것은 %s로 끝난 뒤 버립니다', async (_, answer) => {
  const server = holding();
  const today = await openToday({ answer: server.answer });
  const done = today.press().catch(() => undefined);
  today.received({}, TOMORROW);
  expect(today.pressedDates()).toEqual([TODAY]);
  await server.release(answer());
  await done;
  expect(today.pressedDates()).toEqual([]);
});

test('같은 날 응답을 다시 받아도 다른 날짜의 것은 남습니다', async () => {
  const today = await openToday();
  await today.press(DAY_BEFORE);
  today.received();
  expect(today.pressedDates()).toEqual([DAY_BEFORE]);
});

test('반응을 확인한 뒤 시작한 응답은 그대로 따릅니다(다른 기기에서 끔)', async () => {
  const today = await openToday();
  await today.press();
  today.received();
  expect(today.isLiked()).toBe(false);
});

test('반응을 확인하기 전에 시작한 응답이 늦게 와도 켜진 채이고 캐시를 다시 고칩니다', async () => {
  const today = await openToday();
  const epoch = today.reactions.epoch();
  await today.press();
  await today.repository.store(CACHE_KEY, dailyWith(false));
  today.received({ epoch });
  await flush();
  expect(today.isLiked()).toBe(true);
  expect(await today.cachedReaction()).toBe('like');
});

test('요청 중에 온 응답은 보이는 값을 바꾸지 않고, 실패하면 그 응답의 값으로 돌아갑니다', async () => {
  const server = holding();
  const today = await openToday({ answer: server.answer });
  const done = today.press().catch(() => undefined);
  today.received({ response: dailyWith(true) });
  expect(today.isLiked()).toBe(true);
  await server.release(notFound());
  await done;
  expect(today.isLiked()).toBe(true);
});

test('요청 중에 온 캐시 값은 확인된 값으로 보지 않습니다', async () => {
  const server = holding();
  const today = await openToday({ answer: server.answer });
  const done = today.press().catch(() => undefined);
  today.received({ response: dailyWith(true), fromCache: true });
  await server.release(notFound());
  await done;
  expect(today.isLiked()).toBe(false);
  expect(today.methods()).toEqual(['PUT']);
});

test('캐시 키를 찾다 난 오류는 보고만 하고 반응은 남습니다', async () => {
  const today = await openToday({
    cacheKeyOf: () => {
      throw new OfflineError();
    },
  });
  const epoch = today.reactions.epoch();
  await today.press();
  today.received({ epoch });
  await flush();
  expect(today.isLiked()).toBe(true);
  expect(today.reporter.errors).toHaveLength(2);
});

test('다른 날짜의 같은 슬롯은 따로 봅니다', async () => {
  const today = await openToday();
  await today.press(DAY_BEFORE);
  expect(today.isLiked()).toBe(false);
});

test('모르는 반응 값은 반응 없음입니다', () => {
  const text = { slot: 'daily.fortune.head', reaction: 'wow' as 'like' };
  expect(isLiked({}, TODAY, text)).toBe(false);
});
