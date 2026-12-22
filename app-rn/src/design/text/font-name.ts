/** 굵기와, 글꼴 파일 이름에 쓰는 굵기 이름. */
export const FONT_WEIGHT_NAMES = {
  '400': 'Regular',
  '500': 'Medium',
  '600': 'SemiBold',
  '700': 'Bold',
} as const;

export type FontWeight = keyof typeof FONT_WEIGHT_NAMES;

export interface FontFamilyInfo {
  readonly weights: readonly FontWeight[];
  readonly coverage: string;
  /** 기준선 위와 아래의 높이. 글자 크기에 대한 비율입니다. */
  readonly ascent: number;
  readonly descent: number;
}

/**
 * 굵기 하나를 가리키는 글꼴 이름. 예: `Pretendard-Medium`
 *
 * family와 `fontWeight`로 고르면 Android 8.1 이하의 RN이 500과 600을 보통 굵기로 그립니다.
 */
export const fontNameOf = (family: string, weight: FontWeight): string =>
  `${family.replaceAll(' ', '')}-${FONT_WEIGHT_NAMES[weight]}`;
