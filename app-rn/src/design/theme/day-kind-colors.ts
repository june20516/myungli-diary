import type { ColorTokens } from '../tokens/gen/tokens';

import type { components } from '@/core/api/gen/schema';

type DayKind = components['schemas']['DayKind'];

export interface BadgeColors {
  /** 없으면 투명입니다. */
  readonly bg?: string;
  readonly fg: string;
  /** 1px 안쪽 테두리. */
  readonly border?: string;
}

/** 날의 성격을 강조하는 색(`badge.*`). 총운의 배지와 강조한 태그가 같습니다. */
export function dayKindBadgeColors(colors: ColorTokens, kind: DayKind): BadgeColors {
  switch (kind) {
    case 'yongsin_day':
      return { bg: colors.badgeGoodBg, fg: colors.badgeGoodFg };
    case 'gwiin_day':
      return { bg: colors.badgeGwiinBg, fg: colors.badgeGwiinFg };
    case 'gisin_day':
      return { bg: colors.badgeGisinBg, fg: colors.badgeGisinFg };
    case 'ordinary_day':
      return { fg: colors.badgeOrdinaryFg, border: colors.badgeOrdinaryBorder };
  }
}
