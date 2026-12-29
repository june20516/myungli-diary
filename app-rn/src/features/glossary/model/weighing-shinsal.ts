import type { components } from '@/core/api/gen/schema';

/**
 * 뜻 아래에 마무리 한 줄을 두는 흉한 신살(D124 ⑦, V120, V125). 목록의 주인은 design 계약
 * `explain-sheet.parts.weighingNote.targets`입니다.
 */
export const weighingShinsal: ReadonlySet<string> = new Set([
  'gosin',
  'gwasuk',
  'wonjin',
  'gugyo',
  'cheonra_jimang',
  'sipak_daepae',
  'eumchak_yangcha',
  'dohwa',
  'gongmang',
  'yangin',
  'goegang',
] satisfies components['schemas']['ShinsalKind'][]);

/** 원국 신살(`shinsal.<값>`)이나 같은 신살의 오늘 태그(`tag.<키>`) 용어에 마무리 한 줄을 두는지. */
export function hasWeighingNote(termId: string): boolean {
  const [category, value = ''] = termId.split('.');
  return (category === 'shinsal' || category === 'tag') && weighingShinsal.has(value);
}
