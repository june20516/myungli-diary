import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';

import { AppIcon } from '../../elements/app-icon';
import type { IconName } from '../../elements/icon-names';
import { ListDivider } from '../../elements/surfaces';
import { haptics } from '../../interaction/haptics';
import { InkPressable } from '../../interaction/ink-pressable';
import { useMotionPrefs } from '../../interaction/motion-prefs';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { iconSizes, motion, radii, space } from '../../tokens/gen/tokens';

/** 줄의 최소 높이. 글자가 커지면 줄도 커집니다. */
export const SETTINGS_ROW_MIN_HEIGHT = 52;

type Press = (() => void) | undefined;

export type SettingsRowProps = {
  label: string;
  /** 앞 아이콘. 설정 화면의 메뉴 줄에만 둡니다. */
  leading?: IconName;
  testID?: string | undefined;
} & (
  | {
      /** `navigate`는 다른 화면으로, `destructive`는 로그아웃과 계정 삭제입니다. */
      variant: 'navigate' | 'destructive';
      /** 없으면 꺼짐입니다. 다른 변형도 같습니다. */
      onPress?: Press;
    }
  | {
      /** 값을 고르는 시트를 엽니다. 값이 비면 이름만 그립니다. */
      variant: 'value';
      value?: string | undefined;
      onPress?: Press;
    }
  | {
      /** 시트 안에서 하나 고르기. 누르면 바로 값이 바뀝니다(V58). */
      variant: 'select';
      selected: boolean;
      onPress?: Press;
    }
  | {
      variant: 'toggle';
      toggled: boolean;
      onToggle?: ((toggled: boolean) => void) | undefined;
    }
  | {
      /** 누를 수 없는 정보 줄(V122). */
      variant: 'readonly';
      value?: string | undefined;
    }
);

/** 설정 한 줄(`settings-row`). 줄 전체가 한 덩어리로 눌리고 읽힙니다. */
export function SettingsRow(props: SettingsRowProps) {
  const { variant, label, testID } = props;
  switch (variant) {
    case 'readonly':
      return (
        <View testID={testID} accessible accessibilityLabel={spoken(label, props.value)}>
          <Content label={label} leading={props.leading}>
            <Value text={props.value} />
          </Content>
        </View>
      );
    case 'toggle': {
      const { toggled, onToggle } = props;
      const isOff = onToggle === undefined;
      return (
        <Pressable
          testID={testID}
          disabled={isOff}
          onPress={() => {
            haptics.selection();
            onToggle?.(!toggled);
          }}
          accessibilityRole="switch"
          accessibilityState={{ checked: toggled }}
          accessibilityLabel={label}
        >
          <Content label={label} leading={props.leading} isOff={isOff}>
            <Switch isOn={toggled} isOff={isOff} />
          </Content>
        </Pressable>
      );
    }
    case 'select':
      return (
        <InkPressable
          testID={testID}
          disabled={props.onPress === undefined}
          onPress={props.onPress}
          accessibilityRole="radio"
          accessibilityState={{ checked: props.selected }}
          accessibilityLabel={label}
        >
          <Content label={label} leading={props.leading} isOff={props.onPress === undefined}>
            {props.selected && <Check />}
          </Content>
        </InkPressable>
      );
    case 'navigate':
    case 'value':
    case 'destructive': {
      const value = variant === 'value' ? props.value : undefined;
      const isOff = props.onPress === undefined;
      return (
        <InkPressable
          testID={testID}
          disabled={isOff}
          onPress={props.onPress}
          accessibilityLabel={spoken(label, value)}
        >
          <Content
            label={label}
            leading={props.leading}
            isOff={isOff}
            isDestructive={variant === 'destructive'}
          >
            <Value text={value} isBesideChevron />
            {variant !== 'destructive' && <Chevron />}
          </Content>
        </InkPressable>
      );
    }
  }
}

const spoken = (label: string, value: string | undefined) => (value ? `${label}, ${value}` : label);

function Content({
  label,
  leading,
  isOff = false,
  isDestructive = false,
  children,
}: {
  label: string;
  leading: IconName | undefined;
  isOff?: boolean;
  isDestructive?: boolean;
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  const color = isOff ? colors.disabledFg : colors.textPrimary;
  return (
    <View testID="settings-row-content" style={styles.row}>
      {leading && (
        <View style={styles.leading}>
          <AppIcon
            name={leading}
            size={iconSizes.s20}
            weight={isDestructive ? 'regular' : 'light'}
            color={color}
          />
        </View>
      )}
      <AppText
        type="bodyUi"
        color={color}
        {...(isDestructive && { weight: '600' })}
        style={styles.label}
      >
        {label}
      </AppText>
      {children}
    </View>
  );
}

/**
 * 오른쪽 값. 줄 안쪽 폭의 절반까지 쓰고 넘치면 오른쪽 맞춤으로 줄을 바꿉니다. 꺾쇠 앞 값(`value`)은 여백까지 더한
 * 줄 너비의 절반이라 그만큼 왼쪽으로 더 나갑니다.
 */
function Value({
  text,
  isBesideChevron = false,
}: {
  text: string | undefined;
  isBesideChevron?: boolean;
}) {
  const { colors } = useTheme();
  if (!text) return null;
  return (
    <View style={[styles.value, isBesideChevron && styles.valueBesideChevron]}>
      <AppText
        type="bodyUi"
        color={colors.textSecondary}
        style={[styles.valueText, isBesideChevron && styles.valueTextBesideChevron]}
      >
        {text}
      </AppText>
    </View>
  );
}

function Chevron() {
  const { colors } = useTheme();
  return (
    <View style={styles.chevron}>
      <AppIcon name="caretRight" size={iconSizes.s16} color={colors.textSecondary} />
    </View>
  );
}

function Check() {
  const { colors } = useTheme();
  return (
    <View style={styles.trailing}>
      <AppIcon name="check" size={iconSizes.s20} weight="regular" color={colors.actionPrimary} />
    </View>
  );
}

const SWITCH = { width: 44, height: 26, inset: 3 } as const;
const THUMB = SWITCH.height - SWITCH.inset * 2;

/** 켜고 끄는 스위치의 모양. 누름과 읽기는 줄이 맡습니다. */
function Switch({ isOn, isOff }: { isOn: boolean; isOff: boolean }) {
  const { colors } = useTheme();
  const { reduceMotion } = useMotionPrefs();
  const transition = {
    transitionDuration: reduceMotion ? 0 : motion.short,
    transitionTimingFunction: cubicBezier(...motion.seep),
  };
  const enabledTrack = isOn ? colors.actionPrimary : colors.line;
  return (
    <Animated.View
      testID="settings-row-switch"
      style={[
        styles.track,
        transition,
        {
          transitionProperty: 'backgroundColor',
          backgroundColor: isOff ? colors.disabledFg : enabledTrack,
        },
      ]}
    >
      <Animated.View
        style={[
          styles.thumb,
          transition,
          {
            transitionProperty: 'transform',
            transform: [{ translateX: isOn ? SWITCH.width - THUMB - SWITCH.inset * 2 : 0 }],
            backgroundColor: colors.bgSheet,
          },
        ]}
      />
    </Animated.View>
  );
}

/** 묶음 안내의 최대 줄 수(`groupNote.maxLines`). */
export const SETTINGS_NOTE_MAX_LINES = 2;

/** 설정 줄 묶음 카드(`settings-row` `group`). 카드 위 자리에는 묶음 제목이나 안내(V50) 중 하나를 둡니다. */
export function SettingsGroup({
  heading,
  children,
}: {
  heading?: { title: string } | { note: string; testID?: string };
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.group}>
      {heading && 'title' in heading && (
        <AppText
          type="captionMd"
          color={colors.textSecondary}
          accessibilityRole="header"
          style={styles.heading}
        >
          {heading.title}
        </AppText>
      )}
      {heading && 'note' in heading && (
        <AppText
          type="captionMd"
          color={colors.textSecondary}
          numberOfLines={SETTINGS_NOTE_MAX_LINES}
          testID={heading.testID}
          style={styles.heading}
        >
          {heading.note}
        </AppText>
      )}
      <View style={[styles.card, { backgroundColor: colors.bgSheet }]}>
        {Children.toArray(children).map((row, index) => (
          <Fragment key={index}>
            {index > 0 && <ListDivider />}
            {row}
          </Fragment>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: SETTINGS_ROW_MIN_HEIGHT,
    paddingHorizontal: space.s16,
    paddingVertical: space.s12,
  },
  leading: { marginRight: space.s12 },
  label: { flex: 1 },
  value: { maxWidth: '50%', marginLeft: space.s8 },
  valueBesideChevron: { marginLeft: space.s8 + space.s16 },
  valueText: { textAlign: 'right' },
  valueTextBesideChevron: { marginLeft: -space.s16 },
  chevron: { marginLeft: space.s4 },
  trailing: { marginLeft: space.s8 },
  track: {
    width: SWITCH.width,
    height: SWITCH.height,
    marginLeft: space.s8,
    padding: SWITCH.inset,
    borderRadius: radii.full,
  },
  thumb: { width: THUMB, height: THUMB, borderRadius: THUMB / 2 },
  group: { marginBottom: space.s24 },
  heading: { marginHorizontal: space.s16, marginBottom: space.s8 },
  card: { borderRadius: radii.md, overflow: 'hidden' },
});
