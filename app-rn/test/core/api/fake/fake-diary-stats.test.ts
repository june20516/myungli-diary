import { fakeDiaryStats } from '@/core/api/fake/fake-diary-stats';
import type { components } from '@/core/api/gen/schema';

type DiarySummary = components['schemas']['DiarySummary'];
type Tag = components['schemas']['Tag'];

let nextId = 0;
function entry(
  date: string,
  options: { dayKind?: DiarySummary['dayKind']; tags?: Record<string, Tag['polarity']> } = {},
): DiarySummary {
  nextId += 1;
  const tags = Object.entries(options.tags ?? {}).map(([key, polarity]) => ({ key, polarity }));
  return {
    id: String(nextId),
    date,
    createdAt: `${date}T09:00:00Z`,
    excerpt: '본문',
    featuredTags: tags,
    allTags: tags,
    ...(options.dayKind && { dayKind: options.dayKind }),
  };
}

test('편수는 편 단위, 그날 성격은 날짜 단위이고 성격이 없는 날은 세지 않습니다', () => {
  const stats = fakeDiaryStats([
    entry('2026-10-12', { dayKind: 'yongsin_day' }),
    entry('2026-10-12', { dayKind: 'yongsin_day' }),
    entry('2026-10-08', { dayKind: 'gisin_day' }),
    entry('2026-10-05'),
  ]);

  expect(stats.entryCount).toBe(4);
  expect(stats.dayKinds).toEqual([
    { dayKind: 'gwiin_day', days: 0 },
    { dayKind: 'yongsin_day', days: 1 },
    { dayKind: 'gisin_day', days: 1 },
    { dayKind: 'ordinary_day', days: 0 },
  ]);
});

test('태그는 날짜가 많은 순, 같으면 키 순으로 셋까지입니다', () => {
  const { topTags } = fakeDiaryStats([
    entry('2026-10-01', { tags: { zeta: 'good', beta: 'neutral' } }),
    entry('2026-10-02', { tags: { zeta: 'good', alpha: 'bad' } }),
    entry('2026-10-03', { tags: { gamma: 'bad' } }),
    entry('2026-10-03', { tags: { gamma: 'bad' } }),
  ]);

  expect(topTags.map(({ tag, days }) => [tag.key, days])).toEqual([
    ['zeta', 2],
    ['alpha', 1],
    ['beta', 1],
  ]);
});

test('길흉은 가장 최근 날짜의 값입니다', () => {
  const { topTags } = fakeDiaryStats([
    entry('2026-10-09', { tags: { x: 'bad' } }),
    entry('2026-10-01', { tags: { x: 'good' } }),
  ]);

  expect(topTags).toEqual([{ tag: { key: 'x', polarity: 'bad' }, days: 2 }]);
});

test('일기가 없으면 모두 0입니다', () => {
  const stats = fakeDiaryStats([]);

  expect(stats).toMatchObject({ entryCount: 0, topTags: [] });
  expect(stats.dayKinds.map(({ days }) => days)).toEqual([0, 0, 0, 0]);
});
