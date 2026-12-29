import { Platform, type TextStyle } from 'react-native';

import { fontNameOf, type FontWeight } from './font-name';
import { bundledFonts } from './gen/bundled-fonts';

/** 획에 더하는 두께(글자 크기의 비율). Flutter가 본문 크기에서 더하는 만큼입니다. */
const EMBOLDEN_RATIO = 1 / 26;

/**
 * `family`를 `weight`로 그리는 스타일. 그 굵기가 없는 글꼴은 가진 것 중 가장 가까운 굵기로 그립니다.
 *
 * 원래 앱처럼, 600 이상을 200 넘게 가는 글꼴로 그릴 때는 획을 두껍게 합니다. iOS에서는 획을 옆으로 한 번 더
 * 그립니다. Android에서는 볼드체 텍스트 설정에 따라 RN이 스스로 합니다(`modules/text-scale`).
 */
export function nativeFontStyle(
  family: string,
  weight: FontWeight,
  { fontSize, color }: { fontSize: number; color: string },
): TextStyle {
  const nearest = nearestWeight(family, weight);
  const isTooLight = Number(weight) >= 600 && Number(weight) - Number(nearest) >= 200;
  return {
    fontFamily: fontNameOf(family, nearest),
    ...(Platform.OS === 'ios' &&
      isTooLight && {
        textShadowColor: color,
        textShadowOffset: { width: fontSize * EMBOLDEN_RATIO, height: 0 },
        textShadowRadius: 0,
      }),
  };
}

function nearestWeight(family: string, weight: FontWeight): FontWeight {
  const distance = (candidate: FontWeight) => Math.abs(Number(candidate) - Number(weight));
  return (bundledFonts[family]?.weights ?? [weight]).reduce((best, candidate) =>
    distance(candidate) < distance(best) ? candidate : best,
  );
}
