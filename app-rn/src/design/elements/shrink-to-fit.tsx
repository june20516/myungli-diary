import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

/** 내용을 꺾지 않고 한 줄로 놓을 만큼 넓은 폭. */
const UNBOUNDED = 1000;

/** 내용을 제 크기로 놓고, `side` 정사각형보다 크면 비율을 지켜 줄여 가운데에 넣습니다. 키우지는 않습니다. */
export function ShrinkToFit({ side, children }: { side: number; children: ReactNode }) {
  const [natural, setNatural] = useState({ width: 0, height: 0 });
  const scale = Math.min(1, side / Math.max(natural.width, natural.height, side));
  return (
    <View style={[styles.box, { width: side, height: side }]}>
      <View style={styles.unbounded}>
        <View
          testID="shrink-to-fit"
          onLayout={({ nativeEvent: { layout } }) => {
            setNatural({ width: layout.width, height: layout.height });
          }}
          style={{ transform: [{ scale }] }}
        >
          {children}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  unbounded: { position: 'absolute', width: UNBOUNDED, alignItems: 'center' },
});
