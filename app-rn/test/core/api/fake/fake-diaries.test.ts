import { createFakeApi, scenarioOf } from '../../../support/fixture-files';

const TODAY = '2026-10-13';
const WRITTEN_ID = '7b1c2a54-3d0e-4f6a-9b21-5e8f40c1a005';
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

function openDiaries(scenarioId: string) {
  const { api } = createFakeApi(scenarioOf(scenarioId));
  const list = async (query: Record<string, string | number> = {}) => {
    const { data } = await api.GET('/v1/diaries', { params: { query } });
    if (!data) throw new Error('목록이 없습니다');
    return data;
  };
  return {
    api,
    list,
    dates: async (query?: Record<string, string | number>) =>
      (await list(query)).items.map(({ date }) => date),
    create: async (date: string, body: string) => {
      const { data, response } = await api.POST('/v1/diaries', {
        body: { date, body },
      });
      if (!data) throw new Error('일기가 없습니다');
      return { ...data, status: response.status };
    },
    get: async (id: string) =>
      (await api.GET('/v1/diaries/{id}', { params: { path: { id } } })).data,
    remove: async (id: string) =>
      (await api.DELETE('/v1/diaries/{id}', { params: { path: { id } } })).response.status,
  };
}

let diaries: ReturnType<typeof openDiaries>;
beforeEach(() => {
  diaries = openDiaries('member');
});

describe('목록', () => {
  test('fixture를 날짜 범위로 거르고 최근 날짜부터 줍니다', async () => {
    expect(await diaries.dates()).toEqual(['2026-10-12', '2026-10-08', '2026-10-05', '2026-10-02']);
    expect(await diaries.dates({ from: '2026-10-05', to: '2026-10-08' })).toEqual([
      '2026-10-08',
      '2026-10-05',
    ]);
    expect(await diaries.dates({ from: '2026-10-09', to: '2026-10-11' })).toEqual([]);
  });

  test('태그로 거릅니다', async () => {
    expect(await diaries.dates({ tag: 'clash' })).toEqual(['2026-10-05']);
    expect(await diaries.dates({ tag: 'yongsin_day' })).toEqual([]);
  });

  test('거른 뒤 쪽을 나누고, 마지막 쪽에는 nextCursor가 없습니다', async () => {
    const range = { from: '2026-10-05', to: '2026-10-12', limit: 2 };
    const first = await diaries.list(range);
    expect(first.items.map(({ date }) => date)).toEqual(['2026-10-12', '2026-10-08']);
    const second = await diaries.list({ ...range, cursor: first.nextCursor ?? '' });
    expect(second.items.map(({ date }) => date)).toEqual(['2026-10-05']);
    expect(second.nextCursor).toBeUndefined();
    expect((await diaries.list()).nextCursor).toBeUndefined();
  });

  test('한 날짜가 두 쪽에 나뉘어도 순서를 지킵니다', async () => {
    const full = openDiaries('diary-day-full');
    const first = await full.list({ limit: 6 });
    const second = await full.list({ limit: 6, cursor: first.nextCursor ?? '' });
    const all = [...first.items, ...second.items].filter(({ date }) => date === TODAY);
    const times = all.map(({ createdAt }) => createdAt);
    expect(times).toEqual([...times].sort());
    expect(new Set(all.map(({ id }) => id)).size).toBe(10);
  });

  test.each([
    [{ limit: 0 }, 'limit', 'minimum'],
    [{ limit: 101 }, 'limit', 'maximum'],
    [{ cursor: 'bogus' }, 'cursor', 'format'],
  ])('%j는 거절합니다', async (query, pointer, code) => {
    await expect(diaries.list(query)).rejects.toMatchObject({
      status: 400,
      code: 'request.invalid',
      fieldErrors: [{ pointer, code }],
    });
  });
});

describe('쓰기와 지우기', () => {
  test('쓰면 201이고 목록, 보기, 태그에 바로 보입니다', async () => {
    const created = await diaries.create(TODAY, '오늘 일기');
    expect(created.status).toBe(201);
    expect(created.tags.all).toEqual(['harmony', 'ten_god_rush.bigyeop', 'gongmang', 'yeokma']);
    expect(created.guideQuestion).toBeDefined();
    expect((await diaries.get(created.id))?.body).toBe('오늘 일기');
    const tagged = await diaries.list({ tag: 'ten_god_rush.bigyeop' });
    expect(tagged.items.map(({ id }) => id)).toEqual([created.id]);
  });

  test('지우면 204이고, 없는 일기는 404입니다', async () => {
    const [latest] = (await diaries.list()).items;
    const id = latest?.id ?? '';
    expect(await diaries.remove(id)).toBe(204);
    const notFound = { status: 404, code: 'diary.not_found' };
    await expect(diaries.get(id)).rejects.toMatchObject(notFound);
    await expect(diaries.remove(id)).rejects.toMatchObject(notFound);
    await expect(diaries.get(UNKNOWN_ID)).rejects.toMatchObject(notFound);
  });

  test('회고 집계는 fixture가 아니라 살아 있는 일기로 셉니다', async () => {
    const count = async () => (await diaries.api.GET('/v1/diary-stats')).data?.entryCount ?? 0;
    const before = await count();
    const { id } = await diaries.create(TODAY, '오늘 일기');
    expect(await count()).toBe(before + 1);
    await diaries.remove(id);
    expect(await count()).toBe(before);
  });

  test('되살리기는 앱이 부르지 않아 대역에 없습니다', async () => {
    await expect(
      diaries.api.POST('/v1/diaries/{id}/restore', { params: { path: { id: UNKNOWN_ID } } }),
    ).rejects.toMatchObject({ status: 501 });
  });
});

describe('시나리오', () => {
  test('diary-written은 오늘 일기가 있고, 둘째 편이 그날의 기록을 씁니다', async () => {
    const written = openDiaries('diary-written');
    expect(await written.dates({ from: TODAY, to: TODAY })).toEqual([TODAY]);
    const first = await written.get(WRITTEN_ID);
    expect(first?.body).toBe('회의에서 먼저 말을 꺼냈더니 생각보다 반응이 좋았다.');
    const second = await written.create(TODAY, '둘째');
    expect(second).toMatchObject({ tags: first?.tags, guideQuestion: first?.guideQuestion });
  });

  test('diary-day-full은 오늘 열 편이라 더 쓸 수 없습니다', async () => {
    const full = openDiaries('diary-day-full');
    expect(await full.dates({ from: TODAY, to: TODAY })).toHaveLength(10);
    await expect(full.create(TODAY, '열한째')).rejects.toMatchObject({
      status: 422,
      code: 'diary.day_full',
    });
    expect((await full.create('2026-10-12', '다른 날')).status).toBe(201);
  });
});
