import type { ReactNode } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';

import { hiddenFromReader } from '../elements/hidden-from-reader';
import { useTheme } from '../theme/theme';
import type { TypeTokens } from '../tokens/gen/tokens';

import { bundledFonts } from './gen/bundled-fonts';

/** 글줄을 정하는 글자 토큰과, 토큰과 다른 글자 크기. `AppText`에 준 것과 같게 줍니다. */
export interface LineStyle {
  type: keyof TypeTokens;
  size?: number | undefined;
}

/** 글 한 줄의 치수. 기기 글자 배율을 곱한 값입니다. */
export interface LineMetrics {
  readonly fontSize: number;
  readonly height: number;
  /** 줄 아래끝에서 기준선까지. */
  readonly belowBaseline: number;
}

export function useLineMetrics({ type, size }: LineStyle): LineMetrics {
  const { fontScale } = useWindowDimensions();
  const token = useTheme().type[type];
  const font = bundledFonts[token.fontFamily];
  if (!font) throw new Error(`앱에 심지 않은 글꼴입니다: ${token.fontFamily}`);

  const fontSize = (size ?? token.fontSize) * fontScale;
  const height = (token.lineHeight / token.fontSize) * fontSize;
  const leading = height - (font.ascent + font.descent) * fontSize;
  return { fontSize, height, belowBaseline: font.descent * fontSize + leading / 2 };
}

/**
 * iOS의 RN이 글 안 요소의 아래끝을 줄 아래끝에서 띄우는 거리. 요소 자리에는 글꼴이 없어, 주변 글자와 배율에
 * 상관없이 기본 글꼴(시스템 14)의 기준선 아래 높이만큼 띄웁니다(`RCTTextLayoutManager`).
 */
const IOS_GAP_BELOW = 3.377;

/**
 * `AppText` 안에 끼우는 요소 하나(용어 칩, 근거 아이콘, 화살표). 줄과 같은 높이로 놓여, 안에 같은 글자 토큰의
 * 글을 두면 앞뒤 글자와 기준선이 맞습니다. 줄 높이는 바뀌지 않습니다.
 *
 * 그림만 둡니다. iOS의 `Text`는 안쪽 요소를 스크린리더에 내주지 않으므로, 누르고 읽을 자리는 글 위에 겹칩니다.
 */
export function LineBox({ children, ...line }: LineStyle & { children: ReactNode }) {
  const { height, belowBaseline } = useLineMetrics(line);
  // RN은 요소의 아래끝을 기준선에 놓습니다. 기준선 위로는 절반만 자리를 차지해 줄을 밀어내지 않습니다.
  const aboveBaseline = height - belowBaseline;
  return (
    <View {...hiddenFromReader} style={{ flexDirection: 'row' }}>
      <View
        style={{
          flexDirection: 'row',
          flexShrink: 1,
          alignItems: 'center',
          minHeight: height,
          marginTop: -aboveBaseline / 2,
          marginBottom: -(Platform.OS === 'ios' ? IOS_GAP_BELOW : belowBaseline),
        }}
      >
        {children}
      </View>
    </View>
  );
}
