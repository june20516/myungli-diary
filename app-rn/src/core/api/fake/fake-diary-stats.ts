import type { components } from '../gen/schema';

type DiarySummary = components['schemas']['DiarySummary'];
type DiaryStats = components['schemas']['DiaryStats'];
type Polarity = components['schemas']['Tag']['polarity'];

const MAX_TOP_TAGS = 3;
const DAY_KINDS = ['gwiin_day', 'yongsin_day', 'gisin_day', 'ordinary_day'] as const;

/**
 * 살아 있는 일기의 회고 집계(server 결정 S146).
 *
 * - `entryCount`는 편 단위, 나머지는 날짜 단위입니다. 하루에 여러 편이어도 한 번 셉니다.
 * - `dayKind`가 없는 날(1.1.0 전 기록)은 어디에도 세지 않습니다.
 * - `topTags`는 날짜 수가 많은 순, 같으면 키 순입니다. 길흉은 가장 최근 날짜의 값입니다.
 */
export function fakeDiaryStats(entries: readonly DiarySummary[]): DiaryStats {
  const kindByDate = new Map<string, string>();
  const datesByTag = new Map<string, Map<string, Polarity>>();
  // 최근 날짜를 나중에 넣어 마지막 길흉이 남게 합니다.
  for (const { date, dayKind, featuredTags } of [...entries].sort((a, b) =>
    a.date < b.date ? -1 : 1,
  )) {
    if (dayKind !== undefined) kindByDate.set(date, dayKind);
    for (const { key, polarity } of featuredTags) {
      const dates = datesByTag.get(key) ?? new Map<string, Polarity>();
      datesByTag.set(key, dates.set(date, polarity));
    }
  }

  const kinds = [...kindByDate.values()];
  const topTags = [...datesByTag]
    .map(([key, dates]) => ({
      tag: { key, polarity: [...dates.values()].at(-1) ?? 'neutral' },
      days: dates.size,
    }))
    .sort((a, b) => b.days - a.days || (a.tag.key < b.tag.key ? -1 : 1))
    .slice(0, MAX_TOP_TAGS);

  return {
    entryCount: entries.length,
    dayKinds: DAY_KINDS.map((dayKind) => ({
      dayKind,
      days: kinds.filter((kind) => kind === dayKind).length,
    })),
    topTags,
  };
}
