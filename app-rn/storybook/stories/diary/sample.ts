import { noop } from '../../story';

import type { DiaryEntry } from '@/design/components/diary/diary-entries';
import type { DiaryDayKind } from '@/design/components/diary/diary-row';
import { tagGlyphs } from '@/design/components/sentence/hanja-glyphs';
import type { HanjaTagProps } from '@/design/components/sentence/hanja-tag';

const tag = (key: string, label: string): HanjaTagProps => ({
  glyph: tagGlyphs.get(key) ?? '',
  label,
  onPress: noop,
});

export const tags: readonly HanjaTagProps[] = [
  tag('cheoneul_gwiin', '천을귀인'),
  tag('harmony', '합'),
];

/** 한 줄을 넘어 가로로 미는 태그. */
export const manyTags: readonly HanjaTagProps[] = [
  ...tags,
  tag('dohwa', '도화'),
  tag('yeokma', '역마'),
  tag('hwagae', '화개'),
  tag('gongmang', '공망'),
];

export const dayKind: DiaryDayKind = { kind: 'gwiin_day', label: '귀인의 날', onPress: noop };

export const LONG_EXCERPT =
  '오랜만에 연락이 온 친구와 점심을 먹었다. 이야기가 길어져 오후 일정이 밀렸지만 기분은 좋았다.';

export const entries: readonly DiaryEntry[] = [
  {
    id: '1',
    createdAt: '2026-10-12T08:40:00+09:00',
    excerpt: '아침 공기가 맑아서 산책을 나갔다.',
    onPress: noop,
  },
  { id: '2', createdAt: '2026-10-12T13:05:00+09:00', excerpt: LONG_EXCERPT, onPress: noop },
  { id: '3', createdAt: '2026-10-12T22:30:00+09:00', excerpt: '', onPress: noop },
];
