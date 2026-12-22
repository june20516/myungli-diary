import type { ReactNode } from 'react';
import { Platform, View } from 'react-native';

import { hiddenFromReader } from '../elements/hidden-from-reader';

import { type LineStyle, useLineMetrics } from './line-metrics';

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
  const { height, belowBaseline, shift } = useLineMetrics(line);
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
          // 안에 둔 글은 스스로 `shift`만큼 내려가므로, 자리를 그만큼 올립니다.
          marginBottom: Platform.OS === 'ios' ? shift - IOS_GAP_BELOW : -belowBaseline,
        }}
      >
        {children}
      </View>
    </View>
  );
}
