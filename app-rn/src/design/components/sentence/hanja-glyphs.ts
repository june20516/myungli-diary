import type { components } from '@/core/api/gen/schema';

type Schemas = components['schemas'];

/** 날의 성격의 한자(`hanja-tag` `parts.glyphs`, V70). */
export const dayKindGlyphs: Readonly<Record<Schemas['DayKind'], string>> = {
  gwiin_day: '貴',
  yongsin_day: '用',
  gisin_day: '忌',
  ordinary_day: '平',
};

/** 십성 묶음의 한자. */
export const tenGodGroupGlyphs: Readonly<Record<Schemas['TenGodGroup'], string>> = {
  bigyeop: '比',
  siksang: '食',
  jaeseong: '財',
  gwanseong: '官',
  inseong: '印',
};

/** 택일 덕일의 한자(V119). 두 덕의 글자가 같고 이름으로 구분합니다. */
export const dayVirtueGlyphs: ReadonlyMap<string, string> = new Map([
  ['cheondeok_day', '德'],
  ['woldeok_day', '德'],
]);

/** 사주 기운 태그의 한자. 키는 server 길흉 표와 같습니다. */
export const tagGlyphs: ReadonlyMap<string, string> = new Map([
  ['harmony', '合'],
  ['clash', '沖'],
  ['clash_day_branch', '沖'],
  ['clash_month_branch', '沖'],
  // 일지 충과 월지 충으로 나뉘기 전에 저장한 일기에 남은 키입니다.
  ['big_change', '沖'],
  ['hyeong', '刑'],
  ['cheoneul_gwiin', '天'],
  ['dohwa', '桃'],
  ['yeokma', '驛'],
  ['hwagae', '華'],
  ['gongmang', '空'],
  ['gosin', '孤'],
  ['gwasuk', '寡'],
  ['wonjin', '元'],
  ['yongsin_day', '用'],
  ['gwiin_day', '貴'],
  ...Object.entries(tenGodGroupGlyphs).map(
    ([group, glyph]) => [`ten_god_rush.${group}`, glyph] as const,
  ),
]);

/** 색 규칙 시트 점수 항목의 한자(A116). */
export const scoreItemGlyphs: ReadonlyMap<string, string> = new Map([
  ['yongsin_day', '用'],
  ['gwiin_day', '貴'],
  ['hap', '合'],
  ['gisin_day', '忌'],
  ['chung_day_or_month', '沖'],
  ['chung_other', '沖'],
  ['hyeong', '刑'],
]);
