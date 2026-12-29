import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppIcon, iconSizeBeside } from '../../elements/app-icon';
import type { IconName } from '../../elements/icon-names';
import { MIN_TARGET, verticalHitSlop } from '../../interaction/hit-slop';
import { InkPressable } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { useLineMetrics } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';
import { iconSizes, radii, space } from '../../tokens/gen/tokens';

import type { SlotId } from '@/core/ia/ia';

/** 구역 제목의 치수(`section-header` `parts`). `contentGap`과 `sectionGap`은 제목을 놓는 쪽이 씁니다. */
export const sectionHeader = {
  descriptionGap: space.s2,
  contentGap: space.s12,
  sectionGap: space.s32,
  link: { paddingStart: space.s8, chevronGap: space.s2 },
  action: { iconSize: iconSizes.s24, minTarget: MIN_TARGET },
} as const;

/**
 * 구역 제목(`section-header`, V59, V69). 좌우 여백은 놓는 쪽이 줍니다. 제목이 길면 오른쪽 자리는 그대로 두고
 * 남는 폭에서 줄이 바뀝니다.
 */
export function SectionHeader({
  title,
  description,
  trailing,
  titleSlotId,
}: {
  title: string;
  description?: string | undefined;
  /** 오른쪽 자리 하나: `SectionLink`, `SectionAction`, `ReactionButton`. */
  trailing?: ReactNode;
  titleSlotId?: SlotId;
}) {
  const { colors } = useTheme();
  return (
    <View>
      <View style={styles.row}>
        <View style={styles.title}>
          <AppText type="labelLg" weight="600" accessibilityRole="header" testID={titleSlotId}>
            {title}
          </AppText>
        </View>
        {trailing}
      </View>
      {description !== undefined && (
        <AppText type="captionMd" color={colors.textSecondary} style={styles.description}>
          {description}
        </AppText>
      )}
    </View>
  );
}

/** 구역 내용을 더 보는 다른 화면으로 가는 꺾쇠 링크. 폭의 절반을 넘으면 줄이 바뀝니다. */
export function SectionLink({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  const color = theme.colors.actionPrimary;
  const { height } = useLineMetrics({ type: 'labelMd' });
  return (
    <InkPressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={verticalHitSlop(height)}
      inkColor={color}
      borderRadius={radii.sm}
      style={styles.link}
    >
      <AppText type="labelMd" color={color} style={styles.shrinks}>
        {label}
      </AppText>
      <AppIcon
        name="caretRight"
        size={iconSizeBeside(theme.type.labelMd.fontSize)}
        color={color}
        scalesWithText
      />
    </InkPressable>
  );
}

const ACTION_SLOP = sectionHeader.action.minTarget - sectionHeader.action.iconSize;

/** 구역에 바로 하는 동작(더하기). 오른쪽은 구역의 끝이라 누르는 자리를 왼쪽과 위아래로만 넓힙니다. */
export function SectionAction({
  icon,
  label,
  onPress,
  slotId,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  slotId?: SlotId;
}) {
  return (
    <InkPressable
      testID={slotId}
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={{ top: ACTION_SLOP / 2, bottom: ACTION_SLOP / 2, left: ACTION_SLOP, right: 0 }}
      borderRadius={radii.full}
    >
      <AppIcon name={icon} size={sectionHeader.action.iconSize} />
    </InkPressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1 },
  description: { marginTop: sectionHeader.descriptionGap },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sectionHeader.link.chevronGap,
    maxWidth: '50%',
    paddingStart: sectionHeader.link.paddingStart,
  },
  shrinks: { flexShrink: 1 },
});
