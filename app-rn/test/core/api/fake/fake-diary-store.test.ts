import {
  createFakeDiaryStore,
  DIARY_DAY_LIMIT,
  type FakeDiarySeed,
} from '@/core/api/fake/fake-diary-store';
import type { FakeProblem } from '@/core/api/fake/fake-problem';
import type { components } from '@/core/api/gen/schema';
import { calendarDate } from '@/core/clock/calendar-date';

type DiarySummary = components['schemas']['DiarySummary'];
type Tag = components['schemas']['Tag'];

const GWIIN: Tag = { key: 'cheoneul_gwiin', polarity: 'good' };
const CLASH: Tag = { key: 'clash', polarity: 'bad' };
const YEOKMA: Tag = { key: 'yeokma', polarity: 'neutral' };

const question = (messageKey: string, text: string) => ({
  messageKey,
  variant: 1,
  text: { segments: [{ text }] },
});
const GUIDE = question('guide.a', '오늘 눈길이 갔던 장면을 적어 볼까요?');
const OTHER_GUIDE = question('guide.b', '누구와 이야기했나요?');
const DAILY = {
  rulesetVersion: 'r1',
  dayKind: 'yongsin_day',
  tags: { featured: [GWIIN], all: ['cheoneul_gwiin', 'yongsin_day'] },
  guide: GUIDE,
  guideCandidates: [GUIDE, OTHER_GUIDE],
} as unknown as FakeDiarySeed['daily'];

const summary = (id: string, date: string, excerpt: string, tags: Tag[] = []): DiarySummary => ({
  id,
  date,
  createdAt: `${date}T12:00:00Z`,
  excerpt,
  featuredTags: tags,
  allTags: tags,
});

const openStore = (seed: Partial<FakeDiarySeed> = {}) =>
  createFakeDiaryStore({
    summaries: [],
    diaries: [],
    daily: DAILY,
    today: calendarDate(2026, 10, 13),
    now: () => new Date('2026-10-13T03:00:00Z'),
    ...seed,
  });
type Store = ReturnType<typeof openStore>;

const items = (store: Store) => store.list(new URLSearchParams()).items;
const ids = (store: Store) => items(store).map(({ id }) => id);

function problemOf(run: () => unknown): Partial<FakeProblem> {
  try {
    run();
  } catch (error) {
    const { status, code, errors } = error as FakeProblem;
    return { status, code, errors };
  }
  throw new Error('오류가 나야 합니다');
}

describe('처음 상태', () => {
  test('fixture의 요약이 최근 날짜부터 나옵니다', () => {
    const store = openStore({
      summaries: [summary('a', '2026-10-05', '정리'), summary('b', '2026-10-12', '점심', [GWIIN])],
    });

    expect(ids(store)).toEqual(['b', 'a']);
    expect(items(store)[0]?.featuredTags).toEqual([GWIIN]);
    expect(store.get('b').body).toBe('점심');
  });

  test('전체 일기가 같은 id의 요약보다 앞섭니다', () => {
    const store = openStore({
      summaries: [summary('a', '2026-10-13', '앞부분')],
      diaries: [
        {
          id: 'a',
          date: '2026-10-13',
          body: '전체 본문',
          tags: { featured: [], all: [] },
          rulesetVersion: 'r1',
          createdAt: '2026-10-13T12:10:00Z',
          updatedAt: '2026-10-13T12:10:00Z',
        },
      ],
    });

    expect(store.get('a').body).toBe('전체 본문');
  });
});

describe('쓰기', () => {
  test('그날의 태그, 질문, 성격을 함께 기록합니다', () => {
    const store = openStore();
    const diary = store.create({ date: '2026-10-11', body: '새 일기' }, null);

    expect(diary).toMatchObject({
      body: '새 일기',
      tags: DAILY.tags,
      guideQuestion: GUIDE.text,
      rulesetVersion: 'r1',
      dayKind: 'yongsin_day',
      createdAt: '2026-10-13T03:00:00.000Z',
    });
    expect(store.get(diary.id)).toEqual(diary);
    expect(items(store)).toMatchObject([{ excerpt: '새 일기', dayKind: 'yongsin_day' }]);
  });

  test('같은 날 둘째 편은 첫 편의 기록을 쓰고 쓴 순서로 나옵니다', () => {
    const store = openStore();
    const first = store.create({ date: '2026-10-11', body: '첫째' }, null);
    const second = store.create({ date: '2026-10-11', body: '둘째' }, null);

    expect(second).toMatchObject({ tags: first.tags, dayKind: first.dayKind });
    expect(ids(store)).toEqual([first.id, second.id]);
  });

  test('시계가 멈춰 있어도 fixture의 같은 날 일기 뒤에 섭니다', () => {
    const store = openStore({ summaries: [summary('a', '2026-10-13', '먼저')] });
    const created = store.create({ date: '2026-10-13', body: '나중' }, null);

    expect(ids(store)).toEqual(['a', created.id]);
  });

  test('성격을 기록하기 전에 쓴 날짜는 뒤에 써도 성격이 없습니다(D96)', () => {
    const store = openStore({ summaries: [summary('a', '2026-10-12', '점심')] });
    const later = store.create({ date: '2026-10-12', body: '저녁' }, null);

    expect(store.get('a')).not.toHaveProperty('dayKind');
    expect(later).not.toHaveProperty('dayKind');
    expect(items(store).every((item) => !('dayKind' in item))).toBe(true);
  });

  test('열 편까지 쓰고, 지우면 다시 쓸 수 있습니다', () => {
    const store = openStore();
    const write = () => store.create({ date: '2026-10-10', body: '일기' }, null);
    const [first] = Array.from({ length: DIARY_DAY_LIMIT }, write);

    expect(problemOf(write)).toEqual({
      status: 422,
      code: 'diary.day_full',
      errors: [{ field: '/date', code: 'diary.day_full' }],
    });
    store.remove(first?.id ?? '');
    expect(write().body).toBe('일기');
  });

  test('같은 Idempotency-Key는 같은 일기이고, 본문이 다르면 422입니다', () => {
    const store = openStore();
    const input = { date: '2026-10-10', body: '일기' };

    expect(store.create(input, 'k')).toEqual(store.create(input, 'k'));
    expect(items(store)).toHaveLength(1);
    expect(problemOf(() => store.create({ ...input, body: '다름' }, 'k'))).toMatchObject({
      status: 422,
      code: 'idempotency.mismatch',
    });
  });

  test.each([
    [{ date: '2026-10-14', body: '내일' }, 422, 'diary.future_date'],
    [{ date: '2026-10-10', body: '' }, 400, 'request.invalid'],
    [{ date: '2026-10-10', body: '가'.repeat(10_001) }, 400, 'request.invalid'],
    [{ date: '2026-10-10' }, 400, 'request.invalid'],
    [{ body: '날짜 없음' }, 400, 'request.invalid'],
    [{ date: '2026-02-30', body: '없는 날' }, 400, 'request.invalid'],
    ['not json', 400, 'request.malformed'],
  ])('받을 수 없는 본문은 거절합니다 (%#)', (body, status, code) => {
    expect(problemOf(() => openStore().create(body, null))).toMatchObject({ status, code });
  });
});

describe('질문', () => {
  const write = (store: Store, input: object) =>
    store.create({ date: '2026-10-11', body: '일기', ...input }, null);

  test('뗀 편에는 질문이 없고, 같은 날 다음 편은 기본 질문입니다(D116)', () => {
    const store = openStore();

    expect(write(store, { withoutGuideQuestion: true })).not.toHaveProperty('guideQuestion');
    expect(write(store, { withoutGuideQuestion: false }).guideQuestion).toEqual(GUIDE.text);
  });

  test('고른 질문은 그 편에만 남습니다(A115)', () => {
    const store = openStore();
    const { messageKey, variant } = OTHER_GUIDE;

    expect(write(store, { guideQuestion: { messageKey, variant } }).guideQuestion).toEqual(
      OTHER_GUIDE.text,
    );
    expect(write(store, {}).guideQuestion).toEqual(GUIDE.text);
  });

  test('후보에 없는 질문과, 고르면서 떼는 요청은 거절합니다', () => {
    const guideQuestion = { messageKey: 'guide.none', variant: 1 };

    expect(problemOf(() => write(openStore(), { guideQuestion }))).toMatchObject({
      status: 422,
      code: 'diary.guide_invalid',
    });
    expect(
      problemOf(() => write(openStore(), { guideQuestion, withoutGuideQuestion: true })),
    ).toMatchObject({
      status: 400,
      code: 'request.invalid',
      errors: [{ field: '/withoutGuideQuestion' }],
    });
  });
});

test('고치면 본문만 바뀝니다', () => {
  const store = openStore({ summaries: [summary('a', '2026-10-12', '처음', [CLASH])] });
  const before = store.get('a');

  expect(store.update('a', { body: '고친 본문' })).toEqual({
    ...before,
    body: '고친 본문',
    updatedAt: '2026-10-13T03:00:00.000Z',
  });
  expect(problemOf(() => store.update('none', { body: '없음' }))).toMatchObject({
    status: 404,
    code: 'diary.not_found',
  });
});

test('목록의 excerpt는 본문 앞 100자입니다', () => {
  const store = openStore();
  store.create({ date: '2026-10-10', body: '가'.repeat(150) }, null);

  expect(items(store)[0]?.excerpt).toBe('가'.repeat(100));
});

test('allTags는 대표 태그 뒤에 나머지를 길흉과 함께 잇습니다(D115)', () => {
  const store = openStore({
    summaries: [{ ...summary('a', '2026-10-05', '정리', [CLASH]), allTags: [CLASH, YEOKMA] }],
  });
  store.create({ date: '2026-10-11', body: '새 일기' }, null);

  expect(items(store).map(({ allTags }) => allTags)).toEqual([
    [GWIIN, { key: 'yongsin_day', polarity: 'good' }],
    [CLASH, YEOKMA],
  ]);
});
