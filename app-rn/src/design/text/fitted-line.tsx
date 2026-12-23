import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useInlineFrames } from './use-inline-frames';

/** 글이 제 폭대로 놓이게 넉넉히 준 폭. */
const ROOM = 1000;

/** 자리보다 긴 한 줄 글을 자리의 폭까지 가운데로 줄여 그립니다. 높이도 함께 줄고, 짧으면 그대로입니다. */
export function FittedLine({ children }: { children: ReactNode }) {
  const {
    frames: { place, line },
    box,
    inlineRef,
  } = useInlineFrames();
  const scale = place && line && line.width > place.width ? place.width / line.width : 1;
  // 글의 높이를 직접 줄이면 글이 눌려 다시 재어지므로, 여백으로 자리만 줄입니다.
  const spare = line ? line.height * (1 - scale) : 0;
  return (
    <View {...box} style={styles.box}>
      <View ref={inlineRef('place')} style={StyleSheet.absoluteFill} />
      {/* Android는 부모 밖으로 나간 자식도 누름을 받아, 두면 넓은 이 상자가 옆 칸의 누름을 가로챕니다. */}
      <View
        testID="fitted-line-room"
        pointerEvents="none"
        style={[styles.room, { marginVertical: -spare / 2 }]}
      >
        <View ref={inlineRef('line')} style={{ transform: [{ scale }] }}>
          {children}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: 'stretch', alignItems: 'center' },
  room: { width: ROOM, alignItems: 'center' },
});
