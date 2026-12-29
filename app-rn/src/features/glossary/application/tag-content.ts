import type { GlossaryNames } from '../model/glossary-names';

import { tagGlyphs } from '@/design/components/sentence/hanja-glyphs';

/** 한자와 이름을 보이는 태그. */
export interface TagContent {
  readonly glyph: string;
  readonly label: string;
}

/** 사주 기운 태그. 사전에 이름이 없거나 한자 표에 없으면(D76, A112) null이라 그리지 않습니다. */
export function tagContentOf(key: string, names: GlossaryNames): TagContent | null {
  const label = names.valueName('tag', key);
  const glyph = tagGlyphs.get(key);
  return label !== null && glyph !== undefined ? { glyph, label } : null;
}

/** 그리지 못한 태그의 용어 id. 사전과 계약이 어긋난 것을 알도록 보고합니다. */
export const tagGapsOf = (tags: readonly { key: string }[], names: GlossaryNames): string[] =>
  tags.filter(({ key }) => tagContentOf(key, names) === null).map(({ key }) => `tag.${key}`);
