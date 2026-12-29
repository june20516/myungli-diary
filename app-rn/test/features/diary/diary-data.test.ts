import { createAccountData } from '../../support/account-data';
import { jsonResponse, pathOfRequest, problemResponse } from '../../support/fake-server';
import { openTestDatabase } from '../../support/node-database';

import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';
import {
  createDiaryDraftStore,
  type DiaryDraftTarget,
} from '@/features/diary/data/diary-draft-store';
import { createDiaryRepository } from '@/features/diary/data/diary-repository';
import { diaryWriteEntryOf, groupDiariesByDate } from '@/features/diary/model/diary-list';

type DiarySummary = components['schemas']['DiarySummary'];

const today = '2026-10-13' as CalendarDate;

const summaryOf = (id: string, date: string): DiarySummary => ({
  id,
  date,
  createdAt: `${date}T12:00:00Z`,
  excerpt: '일기',
  featuredTags: [],
  allTags: [],
});

const diary = {
  id: 'x',
  date: today,
  body: '일기',
  tags: { featured: [], all: [] },
  rulesetVersion: 'r1',
  createdAt: '2026-10-13T12:00:00Z',
  updatedAt: '2026-10-13T12:00:00Z',
};

function setUp(answer: (request: Request) => Response) {
  const { api, server } = createAccountData(answer);
  const queries = () =>
    server.requests.map((request) => Object.fromEntries(new URL(request.url).searchParams));
  return { diaries: createDiaryRepository(api), requests: server.requests, queries };
}

const cursorOf = (request: Request) => new URL(request.url).searchParams.get('cursor');

describe('쓰기', () => {
  test('새 일기는 날짜와 본문, 고른 질문을 Idempotency-Key와 함께 보냅니다', async () => {
    const { diaries, requests } = setUp(() => jsonResponse(diary, 201));
    const guideQuestion = { messageKey: 'guide.a', variant: '1' };
    const input = { date: today, body: '일기', guideQuestion };
    expect(await diaries.create(input, 'key-1')).toEqual(diary);
    const [request] = requests;
    expect(request?.method).toBe('POST');
    expect(request?.headers.get('Idempotency-Key')).toBe('key-1');
    expect(await request?.json()).toEqual(input);
  });

  test('하루 상한을 넘으면 diary.day_full입니다', async () => {
    const { diaries } = setUp(() => problemResponse(422, 'diary.day_full'));
    await expect(diaries.create({ date: today, body: '일기' }, 'key')).rejects.toMatchObject({
      code: 'diary.day_full',
    });
  });

  test('고치기는 본문만 보냅니다', async () => {
    const { diaries, requests } = setUp(() => jsonResponse(diary));
    await diaries.update('x', '고친 일기');
    expect(requests[0]?.method).toBe('PUT');
    expect(await requests[0]?.json()).toEqual({ body: '고친 일기' });
  });

  test('지우기는 이미 없으면 던집니다', async () => {
    const { diaries, requests } = setUp((request) =>
      pathOfRequest(request).endsWith('/x')
        ? new Response(null, { status: 204 })
        : problemResponse(404, 'diary.not_found'),
    );
    await diaries.delete('x');
    expect(requests[0]?.method).toBe('DELETE');
    await expect(diaries.delete('y')).rejects.toMatchObject({ code: 'diary.not_found' });
  });
});

describe('읽기', () => {
  test('한 편은 없으면 null이고, 다른 실패는 던집니다', async () => {
    const { diaries } = setUp((request) => {
      if (pathOfRequest(request) === '/v1/diaries/x') return jsonResponse(diary);
      return pathOfRequest(request) === '/v1/diaries/gone'
        ? problemResponse(404, 'diary.not_found')
        : problemResponse(503, 'service.unavailable');
    });
    expect(await diaries.find('x')).toEqual(diary);
    expect(await diaries.find('gone')).toBeNull();
    await expect(diaries.find('y')).rejects.toMatchObject({ status: 503 });
  });

  test('그날의 일기는 다음 쪽이 없을 때까지 이어 받고, server의 순서 그대로입니다', async () => {
    const { diaries, queries } = setUp((request) =>
      cursorOf(request) === null
        ? jsonResponse({ items: [summaryOf('b', today)], nextCursor: 'c1' })
        : jsonResponse({ items: [summaryOf('a', today)] }),
    );
    expect((await diaries.on(today)).map(({ id }) => id)).toEqual(['b', 'a']);
    const day = { from: today, to: today, limit: '100' };
    expect(queries()).toEqual([day, { ...day, cursor: 'c1' }]);
  });

  test('다음 쪽이 끝나지 않으면 다섯 쪽에서, 같은 쪽이 되풀이되면 바로 멈춥니다', async () => {
    const endless = setUp((request) => {
      const page = Number(cursorOf(request) ?? 0) + 1;
      const items = [summaryOf(String(page), `2026-10-0${String(page)}`)];
      return jsonResponse({ items, nextCursor: String(page) });
    });
    const dates = await endless.diaries.datesBetween('2026-10-01' as CalendarDate, today);
    expect([...dates]).toHaveLength(5);

    const repeated = setUp(() =>
      jsonResponse({ items: [summaryOf('a', today)], nextCursor: 'same' }),
    );
    await repeated.diaries.on(today);
    expect(repeated.requests).toHaveLength(2);
  });
});

describe('초안', () => {
  const newDiary: DiaryDraftTarget = { date: today, diaryId: null };
  const existing: DiaryDraftTarget = { date: today, diaryId: 'x' };
  const draftOf = (body: string) => ({ body, guide: null });

  test('쓰면 읽히고, 다시 쓰면 바뀝니다', async () => {
    const drafts = createDiaryDraftStore(openTestDatabase(), 'a');
    expect(await drafts.read(newDiary)).toBeNull();
    await drafts.write(newDiary, draftOf('처음'));
    await drafts.write({ ...newDiary }, draftOf('다시'));
    expect(await drafts.read(newDiary)).toEqual(draftOf('다시'));
  });

  test('계정마다, 새 일기와 고치는 일기마다 따로이고, 지우면 그것만 지워집니다', async () => {
    const database = openTestDatabase();
    const drafts = createDiaryDraftStore(database, 'a');
    await drafts.write(newDiary, draftOf('새 글'));
    await drafts.write(existing, draftOf('고치는 글'));
    expect(await createDiaryDraftStore(database, 'b').read(newDiary)).toBeNull();
    await drafts.remove(newDiary);
    expect(await drafts.read(newDiary)).toBeNull();
    expect(await drafts.read(existing)).toEqual(draftOf('고치는 글'));
  });

  test('고른 질문과 질문을 뗀 것을 구별해 남깁니다(A115, D116)', async () => {
    const drafts = createDiaryDraftStore(openTestDatabase(), 'a');
    const chosen = { body: '글', guide: { messageKey: 'guide.a', variant: '1' } };
    await drafts.write(newDiary, chosen);
    expect(await drafts.read(newDiary)).toEqual(chosen);
    const detached = { body: '글', guide: 'detached' } as const;
    await drafts.write(newDiary, detached);
    expect(await drafts.read(newDiary)).toEqual(detached);
  });
});

test('같은 날의 이웃만 묶고 순서는 바꾸지 않습니다(A72)', () => {
  const diaries = [
    summaryOf('a', '2026-10-12'),
    summaryOf('c', '2026-10-11'),
    summaryOf('b', '2026-10-11'),
    summaryOf('d', '2026-10-12'),
  ];
  const ids = groupDiariesByDate(diaries).map((group) => group.map(({ id }) => id));
  expect(ids).toEqual([['a'], ['c', 'b'], ['d']]);
  expect(groupDiariesByDate([])).toEqual([]);
});

test.each([
  [0, 'first'],
  [1, 'more'],
  [9, 'more'],
  [10, 'full'],
  [11, 'full'],
])('그날 %i편이면 쓰는 입구는 %s입니다(D83 ②)', (count, entry) => {
  expect(diaryWriteEntryOf(count)).toBe(entry);
});
