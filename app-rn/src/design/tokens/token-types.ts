import type { TextStyle } from 'react-native';

import type { FontWeight } from '../text/font-name';

/** 글자 토큰 하나. 글꼴과 굵기는 `AppText`가 글꼴 이름 하나로 바꿉니다. */
export interface TypeStyle {
  readonly fontFamily: string;
  readonly fontSize: number;
  readonly fontWeight: FontWeight;
  readonly letterSpacing: number;
  readonly lineHeight: number;
  readonly fontVariant?: NonNullable<TextStyle['fontVariant']>;
}

/** 앞에서부터 쓰는 글꼴 이름. RN `fontFamily`는 하나만 받아, 대체 글꼴은 그리는 쪽이 구간을 나눠 씁니다. */
export type FontFamilyList = readonly string[];

export interface GradientToken {
  /** CSS 각도(도). 위쪽이 0이고 시계 방향입니다. */
  readonly angle: number;
  /** `position`은 0~1입니다. */
  readonly stops: readonly { readonly color: string; readonly position: number }[];
}
