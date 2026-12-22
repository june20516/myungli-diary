import type { ColorTokens } from '../tokens/gen/tokens';

import type { components } from '@/core/api/gen/schema';

type FiveElement = components['schemas']['FiveElement'];

export interface OhaengColors {
  /** 색 자체를 보이는 견본. */
  readonly swatch: string;
  /** 글자가 얹히는 칸의 바탕. */
  readonly bg: string;
  /** 칸 위의 글자. */
  readonly fg: string;
  /** 칸의 1px 안쪽 테두리. 금과 수에만 있습니다(V98). */
  readonly border: string | null;
  /** `bg.sheet` 흰 원 안의 한자. */
  readonly glyph: string;
}

/** 오행 칸 테두리 굵기(`ohaeng.cell` `border.width`). */
export const OHAENG_BORDER_WIDTH = 1;

export function ohaengColorsOf(colors: ColorTokens, element: FiveElement): OhaengColors {
  switch (element) {
    case 'wood':
      return {
        swatch: colors.ohaengWoodSwatch,
        bg: colors.ohaengWoodBg,
        fg: colors.ohaengWoodFg,
        border: null,
        glyph: colors.ohaengWoodGlyph,
      };
    case 'fire':
      return {
        swatch: colors.ohaengFireSwatch,
        bg: colors.ohaengFireBg,
        fg: colors.ohaengFireFg,
        border: null,
        glyph: colors.ohaengFireGlyph,
      };
    case 'earth':
      return {
        swatch: colors.ohaengEarthSwatch,
        bg: colors.ohaengEarthBg,
        fg: colors.ohaengEarthFg,
        border: null,
        glyph: colors.ohaengEarthGlyph,
      };
    case 'metal':
      return {
        swatch: colors.ohaengMetalSwatch,
        bg: colors.ohaengMetalBg,
        fg: colors.ohaengMetalFg,
        border: colors.ohaengMetalBorder,
        glyph: colors.ohaengMetalGlyph,
      };
    case 'water':
      return {
        swatch: colors.ohaengWaterSwatch,
        bg: colors.ohaengWaterBg,
        fg: colors.ohaengWaterFg,
        border: colors.ohaengWaterBorder,
        glyph: colors.ohaengWaterGlyph,
      };
  }
}
