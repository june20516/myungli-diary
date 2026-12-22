import type { Ref } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppIcon, FilledIcon, iconSizeBeside } from '../../elements/app-icon';
import type { IconName } from '../../elements/icon-names';
import { InkPressable, type ViewHandle } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { type ColorTokens, radii, space } from '../../tokens/gen/tokens';

import { BreathingDots } from './breathing-dots';

import { useMessages } from '@/core/l10n/messages-context';

/**
 * 주 동작 버튼의 변형(`primary-button` `variants`).
 *
 * - `filled`: 화면의 주 동작
 * - `quiet`: 보조 동작. 바탕 없이 글자만입니다.
 * - `destructive`: 되돌릴 수 없는 동작. 글자 앞에 경고 표시가 붙습니다.
 */
export type PrimaryButtonVariant = 'filled' | 'quiet' | 'destructive';

/** 버튼 면의 최소 높이. 글자가 커지면 면도 커집니다. `compact`는 확인 창 안 크기입니다. */
export const primaryButtonHeights = { regular: 52, compact: 44 } as const;

export interface PrimaryButtonProps {
  label: string;
  /** 없으면 꺼짐입니다. */
  onPress?: (() => void) | undefined;
  variant?: PrimaryButtonVariant;
  /** 처리 중. 글자 대신 점이 숨 쉬고 누를 수 없습니다. */
  loading?: boolean;
  /** 처리 중에 스크린리더가 읽을 말. 없으면 "처리 중"입니다. */
  busyLabel?: string;
  /** 글자색. 꺼짐에서는 쓰지 않습니다(예: 도장 위 `seal.on-soft`). */
  labelColor?: string;
  /** 글자 앞 아이콘. 처리 중에는 숨습니다. */
  leadingIcon?: IconName;
  /** `destructive`의 경고 표시. 제목에 이미 표시가 있는 확인 창에서는 끕니다(V65). */
  showCaution?: boolean;
  /** 확인 창(`dialog`)의 버튼 줄에서만 켭니다. */
  compact?: boolean;
  testID?: string | undefined;
  ref?: Ref<ViewHandle>;
}

/** 주 동작 버튼(`primary-button`). 너비는 놓인 자리를 채웁니다. */
export function PrimaryButton({
  label,
  onPress,
  variant = 'filled',
  loading = false,
  busyLabel,
  labelColor,
  leadingIcon,
  showCaution = true,
  compact = false,
  testID,
  ref,
}: PrimaryButtonProps) {
  const { colors, type } = useTheme();
  const { actionBusy } = useMessages();
  const isOff = onPress === undefined;
  const look = isOff ? disabledLook(colors, variant) : lookOf(colors, variant);
  const color = isOff ? look.color : (labelColor ?? look.color);
  const icon = { size: iconSizeBeside(type.labelLg.fontSize), color, scalesWithText: true };

  return (
    <InkPressable
      {...(ref && { ref })}
      testID={testID}
      disabled={isOff || loading}
      onPress={onPress}
      accessibilityLabel={loading ? (busyLabel ?? actionBusy) : label}
      inkColor={color}
      borderRadius={radii.md}
      style={[
        styles.face,
        compact ? styles.compact : styles.regular,
        { backgroundColor: look.background },
      ]}
    >
      {loading ? (
        <BreathingDots color={color} />
      ) : (
        <View style={styles.content}>
          {variant === 'destructive' && showCaution && (
            <FilledIcon name="warningCircle" {...icon} />
          )}
          {leadingIcon && <AppIcon name={leadingIcon} weight="regular" {...icon} />}
          <AppText
            type="labelLg"
            leading="proportional"
            color={color}
            numberOfLines={1}
            style={styles.label}
          >
            {label}
          </AppText>
        </View>
      )}
    </InkPressable>
  );
}

interface Look {
  readonly color: string;
  readonly background: string | undefined;
}

function lookOf(colors: ColorTokens, variant: PrimaryButtonVariant): Look {
  switch (variant) {
    case 'filled':
      return { color: colors.actionOnPrimary, background: colors.actionPrimary };
    case 'quiet':
      return { color: colors.actionPrimary, background: undefined };
    case 'destructive':
      return { color: colors.bgSheet, background: colors.textPrimary };
  }
}

const disabledLook = (colors: ColorTokens, variant: PrimaryButtonVariant): Look => ({
  color: colors.disabledFg,
  background: variant === 'quiet' ? undefined : colors.disabledBg,
});

const styles = StyleSheet.create({
  face: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space.s8,
    borderRadius: radii.md,
  },
  regular: { minHeight: primaryButtonHeights.regular, paddingHorizontal: space.s20 },
  compact: { minHeight: primaryButtonHeights.compact, paddingHorizontal: space.s12 },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.s8, maxWidth: '100%' },
  label: { flexShrink: 1, textAlign: 'center' },
});
