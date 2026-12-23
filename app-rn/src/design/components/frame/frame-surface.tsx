import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { BackdropBlur, BackdropSource } from '../../../../modules/target-blur';
import { useMotionPrefs } from '../../interaction/motion-prefs';
import { useTheme } from '../../theme/theme';
import { borders } from '../../tokens/gen/tokens';

/** 하단 틀의 바탕(`tab-bar`와 `ad-banner`의 `container`). 흐림은 표준편차입니다. */
export const frameSurface = { backdropBlur: 20, topLine: borders.hairline } as const;

/**
 * `behind` 위에 틀(`children`)을 겹칩니다. 틀의 `FrameSurface`에 비치는 것은 `behind`뿐입니다. 투명한 곳이 있으면
 * 흐린 그림 아래로 선명한 화면이 비치므로 늘 화면 바탕을 깝니다.
 */
export function BackdropHost({ behind, children }: { behind: ReactNode; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.fill}>
      <BackdropSource
        testID="frame-backdrop"
        style={[styles.fill, { backgroundColor: colors.bgBase }]}
      >
        {behind}
      </BackdropSource>
      {children}
    </View>
  );
}

/** 뒤가 흐리게 비치는 틀 바탕. 투명도 줄이기면 불투명한 `bg.sheet`입니다. */
export function FrameSurface({
  style,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { scheme, colors } = useTheme();
  const { reduceTransparency } = useMotionPrefs();
  return (
    <View style={style}>
      {!reduceTransparency && (
        <BackdropBlur
          testID="frame-blur"
          sigma={frameSurface.backdropBlur}
          scheme={scheme}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View
        testID="frame-surface"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: reduceTransparency ? colors.bgSheet : colors.barBg },
        ]}
      />
      {children}
    </View>
  );
}

/** 틀 위끝의 선. 내용을 밀지 않습니다. */
export function FrameTopLine() {
  const { colors } = useTheme();
  return <View testID="frame-top-line" style={[styles.line, { backgroundColor: colors.line }]} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  line: { position: 'absolute', top: 0, left: 0, right: 0, height: frameSurface.topLine },
});
