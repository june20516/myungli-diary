import { PixelRatio, Platform } from 'react-native';

import { useTheme } from '../theme/theme';
import type { TypeTokens } from '../tokens/gen/tokens';
import type { TypeStyle } from '../tokens/token-types';

import type { FontFamilyInfo } from './font-name';
import { bundledFonts } from './gen/bundled-fonts';
import { type ScalesWithText, useTextScaler } from './text-scale';

/** 글줄을 정하는 글자 토큰과, 토큰과 다른 값. `AppText`에 준 것과 같게 줍니다. */
export interface LineStyle {
  type: keyof TypeTokens;
  size?: number | undefined;
  /** 글자 크기에 대한 줄 높이의 비율. 없으면 토큰의 비율입니다. */
  lineRatio?: number | undefined;
}

/**
 * 줄 높이에서 글자를 뺀 몫을 나누는 방법. 원래 앱의 글은 위아래 절반씩(`even`) 나누고, Material의 글자 스타일을
 * 물려받지 않은 자리(주 단추 이름, 확인 창 제목, Apple과 Google 로그인 이름)만 글꼴의 위아래 비율
 * (`proportional`)로 나눕니다.
 */
export type Leading = 'even' | 'proportional';

/** 글 한 줄의 치수. 기기 글자 설정을 곱한 값입니다. */
export interface LineMetrics {
  readonly fontSize: number;
  readonly height: number;
  /** 반올림하지 않은 줄 높이. 원래 앱이 글자를 재지 않고 크기와 비율을 곱해 정한 자리에만 씁니다. */
  readonly exactHeight: number;
  /** RN에 줄 줄 높이. RN이 화소에 맞추며 더하는 높이 없이 `height`대로 놓이게 합니다. */
  readonly drawnHeight: number;
  /** 줄 아래끝에서 기준선까지. */
  readonly belowBaseline: number;
  /** RN이 그린 기준선을 `belowBaseline`에 맞추려고 글을 내리는 거리. */
  readonly shift: number;
  /** 입력 칸의 글을 내리는 거리. iOS의 입력 칸은 남는 줄 높이를 모두 글자 위에 둡니다. */
  readonly inputShift: number;
}

export function useLineMetrics(
  { type, size, lineRatio }: LineStyle,
  scalesWithText?: ScalesWithText,
): LineMetrics {
  const token = useTheme().type[type];
  const scale = useTextScaler(scalesWithText);
  return lineMetricsOf(fontOf(token), lineOf(token, lineRatio), scale(size ?? token.fontSize));
}

/** 줄 높이의 비율을 바꾼 글줄. */
export const lineOf = (
  token: Pick<TypeStyle, 'fontSize' | 'lineHeight'>,
  lineRatio: number | undefined,
): Pick<TypeStyle, 'fontSize' | 'lineHeight'> =>
  lineRatio === undefined ? token : { fontSize: 1, lineHeight: lineRatio };

/**
 * 아래끝을 맞춘(`alignItems: 'flex-end'`) 두 글의 기준선이 같아지도록 각 글 아래에 둘 여백. RN의 `baseline`은
 * `AppText`가 옮긴 자리를 모릅니다.
 */
export function useBaselineMargins(first: LineStyle, second: LineStyle): [number, number] {
  const { belowBaseline: a } = useLineMetrics(first);
  const { belowBaseline: b } = useLineMetrics(second);
  return [Math.max(0, b - a), Math.max(0, a - b)];
}

/** 위끝을 맞춘(`alignItems: 'flex-start'`) 두 글의 첫 줄 기준선이 같아지도록 각 글 위에 둘 여백. */
export function useFirstBaselineMargins(first: LineStyle, second: LineStyle): [number, number] {
  const a = aboveBaselineOf(useLineMetrics(first));
  const b = aboveBaselineOf(useLineMetrics(second));
  return [Math.max(0, b - a), Math.max(0, a - b)];
}

const aboveBaselineOf = ({ height, belowBaseline }: LineMetrics) => height - belowBaseline;

/** 앱에 심은 글꼴의 치수. */
export function fontOf({ fontFamily }: Pick<TypeStyle, 'fontFamily'>): FontHeight {
  const font = bundledFonts[fontFamily];
  if (!font) throw new Error(`앱에 심지 않은 글꼴입니다: ${fontFamily}`);
  return font;
}

type FontHeight = Pick<FontFamilyInfo, 'ascent' | 'descent'>;

/**
 * `font`를 `fontSize`로 그린 줄의 치수. 줄 높이는 `line`의 비율을 따릅니다. 원래 앱(Flutter)처럼 줄 높이와
 * 기준선의 자리를 각각 정수로 반올림합니다.
 */
export function lineMetricsOf(
  { ascent, descent }: FontHeight,
  line: Pick<TypeStyle, 'fontSize' | 'lineHeight'>,
  fontSize: number,
  leading: Leading = 'even',
): LineMetrics {
  const exactHeight = (line.lineHeight / line.fontSize) * fontSize;
  const glyphHeight = (ascent + descent) * fontSize;
  const aboveBaseline =
    leading === 'even'
      ? ascent * fontSize + (exactHeight - glyphHeight) / 2
      : exactHeight * (ascent / (ascent + descent));
  const height = Math.round(exactHeight);
  const belowBaseline = height - Math.round(aboveBaseline);

  // RN은 남는 몫을 절반씩 나눕니다. iOS는 글자보다 낮은 줄을 위에서만 줄입니다.
  const drawnSize = drawnFontSize(fontSize);
  const drawnHeight = drawnLineHeight(height);
  const space = (drawnHeight - (ascent + descent) * drawnSize) / 2;
  const isIos = Platform.OS === 'ios';
  const shiftFrom = (spaceBelow: number) => {
    const drawnBaseline = drawnHeight - descent * drawnSize - spaceBelow;
    return height - belowBaseline - drawnBaseline;
  };
  return {
    fontSize: drawnSize,
    height,
    exactHeight,
    drawnHeight,
    belowBaseline,
    shift: shiftFrom(isIos ? Math.max(0, space) : space),
    inputShift: shiftFrom(isIos ? 0 : space),
  };
}

/**
 * RN에 줄 글자 크기. RN Android는 크기를 정수 px로 올려 글이 최대 3% 넓어지므로, 가장 가까운 px가 되게 합니다.
 */
const drawnFontSize = (fontSize: number): number =>
  Platform.OS === 'android' ? toNearestPixel(fontSize) : fontSize;

/** iOS에서 줄 높이를 줄이는 만큼. 100줄을 쌓아도 한 화소가 되지 않습니다. */
const IOS_SLACK_GUARD = 0.002;

/**
 * RN에 줄 줄 높이. RN iOS는 글의 높이가 화소에 꼭 맞으면 한 화소를 더하고, Android는 줄마다 정수 px로 올립니다. 글이
 * 쌓이면 그만큼 아래로 밀립니다.
 */
const drawnLineHeight = (height: number): number =>
  Platform.OS === 'android' ? toNearestPixel(height) : height - IOS_SLACK_GUARD;

/** 올림하면 가장 가까운 px가 되는 값. */
function toNearestPixel(size: number): number {
  const pixels = PixelRatio.getPixelSizeForLayoutSize(size);
  // 나누고 곱한 오차로 다음 px가 되지 않게 조금 뺍니다.
  return (pixels - 0.01) / PixelRatio.get();
}
