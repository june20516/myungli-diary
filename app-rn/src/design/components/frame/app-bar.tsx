import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppIcon } from '../../elements/app-icon';
import { hiddenFromReader } from '../../elements/hidden-from-reader';
import type { IconName } from '../../elements/icon-names';
import { InkPressable } from '../../interaction/ink-pressable';
import { useMotionPrefs } from '../../interaction/motion-prefs';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { iconSizes, radii, space } from '../../tokens/gen/tokens';
import { BreathingDots } from '../action/breathing-dots';
import { SeepPresence } from '../feedback/seep-presence';

import type { SlotId } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';

/** 앱 바의 치수(`app-bar` `parts`). */
export const appBar = {
  height: 44,
  paddingX: space.s16,
  action: { target: 44, iconSize: iconSizes.s24 },
  /** 최대 폭은 동작 아이콘 둘의 자리입니다(V94). */
  textAction: {
    minTarget: 44,
    maxWidth: 88,
    paddingX: space.s8,
    dots: { size: 6, gap: space.s4 },
  },
} as const;

interface AppBarActionProps {
  icon: IconName;
  /** 동작 이름(스크린리더). */
  label: string;
  onPress: () => void;
  slotId?: SlotId;
}

/** 앱 바 오른쪽 동작. 둘까지입니다. */
export type AppBarActions =
  readonly [] | readonly [AppBarActionProps] | readonly [AppBarActionProps, AppBarActionProps];

/** 화면 위 제목과 뒤로, 동작 아이콘(`app-bar`). 바탕과 선, 그림자가 없습니다. */
export function AppBar({
  title,
  titleSlotId,
  onBack,
  actions = [],
  trailing,
}: {
  /** 비면(제목 자리가 없는 입력 화면) 머리 이름도 두지 않습니다. */
  title: string;
  titleSlotId?: SlotId;
  /** 없으면(탭 첫 화면, 돌아갈 곳이 없는 화면) 뒤로 버튼과 그 자리가 없습니다. */
  onBack?: (() => void) | undefined;
  actions?: AppBarActions | undefined;
  /** 오른쪽 끝에 스스로 나타나고 사라지는 동작(공유 버튼). */
  trailing?: ReactNode;
}) {
  return (
    <View style={styles.bar}>
      {onBack && <BackAction onPress={onBack} />}
      <View style={styles.title}>
        {title !== '' && (
          <AppText
            type="subtitle"
            numberOfLines={1}
            accessibilityRole="header"
            testID={titleSlotId}
          >
            {title}
          </AppText>
        )}
      </View>
      {actions.map((action) => (
        <AppBarAction key={action.icon} {...action} />
      ))}
      {trailing}
    </View>
  );
}

/**
 * 일기 쓰기의 앱 바(V82): 뒤로, 가운데 제목이나 초안 상태, 오른쪽 글자 버튼. 양쪽에 같은 폭을 비워 가운데 글이
 * 정중앙에 놓입니다.
 */
export function EditAppBar({
  title,
  titleSlotId,
  onBack,
  status,
  action,
}: {
  title: string;
  titleSlotId?: SlotId;
  onBack: () => void;
  /** 있으면 제목 자리에 대신 보입니다. */
  status?: ReactNode;
  action: AppBarTextActionProps;
}) {
  const { reduceMotion } = useMotionPrefs();
  const hasStatus = status !== undefined && status !== null;
  return (
    <View style={styles.bar}>
      <View style={styles.side}>
        <BackAction onPress={onBack} />
      </View>
      <View style={styles.center}>
        {/* 상태가 보여도 머리 이름은 화면 제목입니다. */}
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={title}
          testID={titleSlotId}
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
        />
        <SeepPresence
          present={!hasStatus}
          animateInitial={false}
          isInstant={reduceMotion}
          testID="app-bar-title"
          style={styles.layer}
        >
          <View {...hiddenFromReader} style={styles.centered}>
            <AppText type="labelLg" numberOfLines={1}>
              {title}
            </AppText>
          </View>
        </SeepPresence>
        <SeepPresence
          present={hasStatus}
          animateInitial={false}
          isInstant={reduceMotion}
          testID="app-bar-status"
          style={styles.layer}
        >
          <View style={styles.centered}>{status}</View>
        </SeepPresence>
      </View>
      <View style={[styles.side, styles.sideEnd]}>
        <AppBarTextAction {...action} />
      </View>
    </View>
  );
}

const BackAction = ({ onPress }: { onPress: () => void }) => (
  <AppBarAction icon="caretLeft" label={useMessages().appBarBack} onPress={onPress} />
);

const AppBarAction = ({ icon, label, onPress, slotId }: AppBarActionProps) => (
  <InkPressable
    testID={slotId}
    accessibilityLabel={label}
    onPress={onPress}
    borderRadius={appBar.action.target / 2}
    style={styles.action}
  >
    <AppIcon name={icon} size={appBar.action.iconSize} />
  </InkPressable>
);

interface AppBarTextActionProps {
  label: string;
  onPress: () => void;
  isDisabled?: boolean;
  /** 저장하는 중이면 글자 자리에 점 셋이 숨 쉬고 다시 누를 수 없습니다. 폭은 그대로입니다. */
  isSaving?: boolean;
  slotId?: SlotId;
}

function AppBarTextAction({
  label,
  onPress,
  isDisabled = false,
  isSaving = false,
  slotId,
}: AppBarTextActionProps) {
  const { colors } = useTheme();
  const { actionBusy } = useMessages();
  const color = isDisabled ? colors.disabledFg : colors.actionPrimary;
  return (
    <InkPressable
      testID={slotId}
      accessibilityLabel={label}
      accessibilityHint={isSaving ? actionBusy : undefined}
      accessibilityState={{ disabled: isDisabled || isSaving, busy: isSaving }}
      disabled={isDisabled || isSaving}
      onPress={onPress}
      inkColor={color}
      borderRadius={radii.sm}
      style={styles.textAction}
    >
      <AppText
        type="labelLg"
        color={color}
        numberOfLines={1}
        style={[styles.shrinks, isSaving && styles.invisible]}
      >
        {label}
      </AppText>
      {isSaving && (
        <View style={styles.dots}>
          <BreathingDots color={color} {...appBar.textAction.dots} />
        </View>
      )}
    </InkPressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: appBar.height,
    paddingHorizontal: appBar.paddingX,
  },
  title: { flex: 1 },
  action: {
    alignItems: 'center',
    justifyContent: 'center',
    width: appBar.action.target,
    height: appBar.action.target,
  },
  side: { width: appBar.textAction.maxWidth, alignItems: 'flex-start' },
  sideEnd: { alignItems: 'flex-end' },
  center: { flex: 1, alignSelf: 'stretch' },
  layer: StyleSheet.absoluteFill,
  centered: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  textAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: appBar.textAction.minTarget,
    maxWidth: appBar.textAction.maxWidth,
    minHeight: appBar.textAction.minTarget,
    paddingHorizontal: appBar.textAction.paddingX,
  },
  shrinks: { flexShrink: 1 },
  invisible: { opacity: 0 },
  dots: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
