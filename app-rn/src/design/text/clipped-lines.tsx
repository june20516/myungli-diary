import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { type LineStyle, useLineMetrics } from './line-metrics';

/**
 * 안의 글을 `lines` 줄까지만 보입니다. 말줄임표 없이 낱말에서 줄을 바꾼 채 자릅니다.
 *
 * `ellipsizeMode="clip"`은 여러 줄에 쓰지 않습니다. iOS는 마지막 줄을 줄바꿈 없이 칸 끝까지 그려 글자가 반쯤
 * 잘리고, Android는 한 줄만 지원합니다.
 */
export function ClippedLines({
  lines,
  style,
  children,
  ...line
}: LineStyle & { lines: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { height } = useLineMetrics(line);
  // `hidden`이면 Yoga가 글의 높이까지 줄여 iOS가 마지막 줄을 끊습니다. `scroll`은 똑같이 자르되 글을 줄이지 않습니다.
  return (
    <View testID="clipped-lines" style={[style, { maxHeight: height * lines, overflow: 'scroll' }]}>
      {children}
    </View>
  );
}
