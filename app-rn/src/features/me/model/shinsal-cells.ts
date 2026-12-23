import { openEnumValues } from '@/core/api/gen/schema';
import type { components } from '@/core/api/gen/schema';
import { isKnown } from '@/core/api/open-enum';

type Schemas = components['schemas'];
type ShinsalAt = Schemas['ShinsalAt'];
type Position = Schemas['Position'];

/** 칸 안의 무리. 이 순서로 놓습니다(`band-table` `bands.shinsal.order`, V121). */
const PLACES = ['stem', 'pillar', 'branch'] as const;

/** 신살이 그 기둥에 걸친 자리. 천간과 지지에 모두 걸치면(일주 신살) `pillar`입니다. */
export type ShinsalPlace = (typeof PLACES)[number];

export interface ShinsalCellItem {
  readonly shinsal: ShinsalAt;
  readonly place: ShinsalPlace;
}

/**
 * 한 기둥의 칸에 놓을 신살을 칸 안 순서대로 줍니다(D124 ①). 무리 순서, 그 안에서는 계약의 열거 순서입니다.
 *
 * - 걸친 기둥마다 하나씩 놓습니다. 세 기둥에 걸친 삼기는 세 칸에 있습니다.
 * - 같은 신살이 한 칸에 두 번 오면 처음 것만 놓습니다. 받은 값은 고치지 않습니다.
 * - 모르는 신살과 이 기둥에 자리가 없는 신살은 놓지 않습니다. 자리가 빈 것은 오류가 아닙니다.
 */
export function shinsalInPillar(
  shinsal: readonly ShinsalAt[],
  pillar: { readonly stem: Position; readonly branch: Position },
): ShinsalCellItem[] {
  const known = openEnumValues.ShinsalKind;
  const byKind = new Map<string, ShinsalCellItem>();
  for (const item of shinsal) {
    const place = placeIn(item, pillar);
    if (place && isKnown(known, item.kind) && !byKind.has(item.kind)) {
      byKind.set(item.kind, { shinsal: item, place });
    }
  }
  const kindOrder = known.flatMap((kind) => byKind.get(kind) ?? []);
  return PLACES.flatMap((place) => kindOrder.filter((item) => item.place === place));
}

function placeIn(
  { positions }: ShinsalAt,
  { stem, branch }: { readonly stem: Position; readonly branch: Position },
): ShinsalPlace | null {
  const isOnStem = positions.includes(stem);
  const isOnBranch = positions.includes(branch);
  if (isOnStem && isOnBranch) return 'pillar';
  if (isOnStem) return 'stem';
  return isOnBranch ? 'branch' : null;
}
