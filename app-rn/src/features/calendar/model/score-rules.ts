/** 점수 항목의 용어 사전 범주. 이름은 `Glossary.values.score_item[id]`입니다. */
export const SCORE_ITEM_CATEGORY = 'score_item';

/** 색 규칙 시트의 표(A116). 더하는 항목이 먼저이고, 점수가 0인 항목은 없습니다. */
export const scoreRules = [
  { id: 'yongsin_day', score: 2 },
  { id: 'gwiin_day', score: 2 },
  { id: 'hap', score: 1 },
  { id: 'gisin_day', score: -1 },
  { id: 'chung_day_or_month', score: -2 },
  { id: 'chung_other', score: -1 },
  { id: 'hyeong', score: -1 },
] as const;

const termIds: Readonly<Record<(typeof scoreRules)[number]['id'], string>> = {
  yongsin_day: 'day_kind.yongsin_day',
  gwiin_day: 'day_kind.gwiin_day',
  gisin_day: 'day_kind.gisin_day',
  hap: 'relation.branch_hap',
  chung_day_or_month: 'relation.chung',
  chung_other: 'relation.chung',
  hyeong: 'relation.hyeong',
};

/** 점수 항목을 풀이하는 용어 id. 모르는 항목이면 null입니다. */
export const scoreItemTermId = (id: string): string | null =>
  (termIds as Partial<Record<string, string>>)[id] ?? null;
