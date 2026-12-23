import { StyleSheet, View } from 'react-native';

import { AppIcon, iconSizeBeside } from '../../elements/app-icon';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { cssGradient } from '../../tokens/css-gradient';
import { radii, space } from '../../tokens/gen/tokens';

import type { SlotId } from '@/core/ia/ia';

/** 열림 꼬리표의 치수(`evidenceSheet.unlockTag`). */
export const unlockTag = {
  height: 24,
  paddingX: space.s8,
  borderWidth: 1,
  iconGap: space.s4,
} as const;

export const UNLOCK_TAG_SLOT: SlotId = 'evidence-sheet.unlock.until';

/** 언제까지 열려 있는지 알리는 꼬리표(V112). 테두리만 열림 색입니다. */
export function UnlockTag({ children }: { children: string }) {
  const { colors, gradients, type } = useTheme();
  return (
    <View
      testID={UNLOCK_TAG_SLOT}
      style={[styles.border, { backgroundImage: cssGradient(gradients.unlocked) }]}
    >
      <View style={[styles.pill, { backgroundColor: colors.bgSheet }]}>
        <AppIcon
          name="clock"
          size={iconSizeBeside(type.captionMd.fontSize)}
          weight="regular"
          color={colors.textSecondary}
          scalesWithText
        />
        <AppText
          type="captionMd"
          color={colors.textSecondary}
          numberOfLines={1}
          style={styles.label}
        >
          {children}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  border: { maxWidth: '100%', padding: unlockTag.borderWidth, borderRadius: radii.full },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: unlockTag.iconGap,
    minHeight: unlockTag.height - unlockTag.borderWidth * 2,
    paddingHorizontal: unlockTag.paddingX,
    borderRadius: radii.full,
  },
  label: { flexShrink: 1 },
});
