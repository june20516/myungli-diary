import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../text/app-text';
import { useTheme } from '../theme/theme';
import { cssGradient } from '../tokens/css-gradient';
import { radii, type TypeTokens } from '../tokens/gen/tokens';

import { hiddenFromReader } from './hidden-from-reader';
import { TextMask } from './text-mask';

/** 열린 구역 왼쪽 세로선의 굵기, 자리, 각도(`unlock.mark` `rule`). */
export const unlockRule = { width: 2, offsetStart: -12, angle: 180 } as const;

/**
 * 구역 제목 글자를 `gradient.unlocked`로 칠합니다(`unlock.mark` `title`). 동작 줄이기에서 `unlock.glint` 대신
 * 그립니다.
 */
export function UnlockMarkTitle({
  type,
  accessibilityRole,
  children,
}: {
  type: keyof TypeTokens;
  accessibilityRole?: 'header';
  children: string;
}) {
  const { gradients } = useTheme();
  return (
    <View testID="unlock-mark-title" style={styles.title}>
      <TextMask
        text={<AppText type={type}>{children}</AppText>}
        paint={
          <View style={[styles.paint, { backgroundImage: cssGradient(gradients.unlocked) }]} />
        }
        accessibilityLabel={children}
        accessibilityRole={accessibilityRole}
      />
    </View>
  );
}

/**
 * 구역 왼쪽 밖 12에 2dp `gradient.unlocked` 세로선을 둡니다(`unlock.mark` `rule`). 구역의 배치는 움직이지 않고,
 * 선이 밖에 그려지므로 부모가 그 자리를 자르지 않아야 합니다.
 */
export function UnlockMarkRule({ children }: { children: ReactNode }) {
  const { gradients } = useTheme();
  return (
    <View>
      {children}
      <View
        {...hiddenFromReader}
        testID="unlock-mark-rule"
        style={[
          styles.rule,
          { backgroundImage: cssGradient(gradients.unlocked, unlockRule.angle) },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { alignSelf: 'flex-start' },
  paint: { flex: 1 },
  rule: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: unlockRule.offsetStart,
    width: unlockRule.width,
    borderRadius: radii.full,
  },
});
