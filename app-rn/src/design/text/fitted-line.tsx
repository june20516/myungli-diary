import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useInlineFrames } from './use-inline-frames';

/** 글이 제 폭대로 놓이게 넉넉히 준 폭. */
const ROOM = 1000;

/** 자리보다 긴 한 줄 글을 자리의 폭까지 가운데로 줄여 그립니다. 짧으면 그대로입니다. */
export function FittedLine({ children }: { children: ReactNode }) {
  const {
    frames: { place, line },
    box,
    inlineRef,
  } = useInlineFrames();
  const scale = place && line && line.width > place.width ? place.width / line.width : 1;
  return (
    <View {...box} style={styles.box}>
      <View ref={inlineRef('place')} style={StyleSheet.absoluteFill} />
      <View style={styles.room}>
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
