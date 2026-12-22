import { StyleSheet } from 'react-native';

import { AppIcon } from '../../elements/app-icon';
import { InkPressable } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { iconSizes, radii, space } from '../../tokens/gen/tokens';

/** 누르는 자리의 최소 높이와, 그보다 낮게 그리는 `soft`의 면 높이. */
export const shareButtonSizes = { target: 44, soft: 36 } as const;

/**
 * 공유 버튼(`share-button`). 공유 미리보기 시트를 엽니다.
 *
 * `icon`은 위 막대의 동작이라 `label`을 스크린리더만 읽고, `soft`는 본문 안 입구라 글자로 보입니다(V26).
 */
export function ShareButton({
  variant,
  label,
  onPress,
  testID,
}: {
  variant: 'icon' | 'soft';
  label: string;
  onPress: () => void;
  testID?: string | undefined;
}) {
  const { colors } = useTheme();
  if (variant === 'icon') {
    return (
      <InkPressable
        testID={testID}
        onPress={onPress}
        accessibilityLabel={label}
        borderRadius={shareButtonSizes.target / 2}
        style={[styles.center, styles.icon]}
      >
        <AppIcon name="export" />
      </InkPressable>
    );
  }
  return (
    <InkPressable
      testID={testID}
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={{ top: SOFT_SLOP, bottom: SOFT_SLOP }}
      inkColor={colors.statusFg}
      borderRadius={radii.md}
      style={[styles.center, styles.soft, { backgroundColor: colors.statusBg }]}
    >
      <AppIcon name="export" size={iconSizes.s16} weight="regular" color={colors.statusFg} />
      <AppText type="labelMd" color={colors.statusFg} style={styles.label}>
        {label}
      </AppText>
    </InkPressable>
  );
}

const SOFT_SLOP = (shareButtonSizes.target - shareButtonSizes.soft) / 2;

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  icon: { width: shareButtonSizes.target, height: shareButtonSizes.target },
  soft: {
    flexDirection: 'row',
    gap: space.s8,
    minHeight: shareButtonSizes.soft,
    paddingHorizontal: space.s16,
    borderRadius: radii.md,
  },
  label: { flexShrink: 1 },
});
