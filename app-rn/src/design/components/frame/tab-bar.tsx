import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcon } from '../../elements/app-icon';
import type { IconName } from '../../elements/icon-names';
import { sealSizes } from '../../elements/seal';
import { StampedSeal } from '../../elements/stamped-seal';
import { haptics } from '../../interaction/haptics';
import { AppText } from '../../text/app-text';
import { FittedLine } from '../../text/fitted-line';
import { useTheme } from '../../theme/theme';
import { iconSizes } from '../../tokens/gen/tokens';

import { FrameTopLine } from './frame-surface';

import { useMessages } from '@/core/l10n/messages-context';

/** 탭 바의 치수(`tab-bar` `parts`). 높이에 아래 안전 영역은 들지 않습니다. */
export const tabBar = { height: 72, minTarget: 48, iconSize: iconSizes.s24, seal: 'row' } as const;

/** 탭과 그 아이콘. 순서대로 놓습니다. */
export const tabIcons = {
  today: 'sun',
  calendar: 'calendarBlank',
  diary: 'notebook',
  me: 'user',
} as const satisfies Record<string, IconName>;

export type Tab = keyof typeof tabIcons;
const tabs = Object.keys(tabIcons) as Tab[];

export interface TabBarProps {
  selected: Tab;
  onSelect: (tab: Tab) => void;
  /** 이미 선택된 탭을 다시 눌렀을 때. 도장은 다시 찍지 않습니다. */
  onReselect?: ((tab: Tab) => void) | undefined;
}

/** 탭 넷의 줄(`tab-bar`). 바탕과 안전 영역은 `BottomBar`가 줍니다. */
export function TabBar({
  selected,
  onSelect,
  onReselect,
  hasTopLine = true,
}: TabBarProps & {
  /** 광고 배너가 보이면 선은 배너 위에 있습니다. */
  hasTopLine?: boolean;
}) {
  const { tabToday, tabCalendar, tabDiary, tabMe } = useMessages();
  const labels = { today: tabToday, calendar: tabCalendar, diary: tabDiary, me: tabMe };
  return (
    <View role="tablist" style={styles.bar}>
      {hasTopLine && <FrameTopLine />}
      {tabs.map((tab) => (
        <TabItem
          key={tab}
          tab={tab}
          label={labels[tab]}
          isSelected={tab === selected}
          onPress={() => {
            if (tab === selected) {
              onReselect?.(tab);
              return;
            }
            haptics.selection();
            onSelect(tab);
          }}
        />
      ))}
    </View>
  );
}

function TabItem({
  tab,
  label,
  isSelected,
  onPress,
}: {
  tab: Tab;
  label: string;
  isSelected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const icon = tabIcons[tab];
  return (
    <Pressable
      testID={`tab-${tab}`}
      accessible
      role="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
      style={styles.tab}
    >
      <View style={styles.icon}>
        {!isSelected && <AppIcon name={icon} size={tabBar.iconSize} color={colors.textSecondary} />}
        <StampedSeal isStamped={isSelected} style={styles.seal} testID={`tab-seal-${tab}`}>
          <AppIcon
            name={icon}
            size={tabBar.iconSize}
            weight="regular"
            color={colors.actionOnPrimary}
          />
        </StampedSeal>
      </View>
      <View style={styles.label}>
        {/* 글자가 커져도 탭 넷이 한 줄에 들어가게, 줄을 바꾸지 않고 폭에 맞춰 줄입니다. */}
        <FittedLine>
          <AppText
            type="captionSm"
            color={isSelected ? colors.actionPrimary : colors.textSecondary}
            {...(isSelected && { weight: '600' })}
          >
            {label}
          </AppText>
        </FittedLine>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: tabBar.height },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: tabBar.minTarget,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: sealSizes[tabBar.seal],
    height: sealSizes[tabBar.seal],
  },
  seal: StyleSheet.absoluteFill,
  label: { alignSelf: 'stretch', paddingHorizontal: 2 },
});
