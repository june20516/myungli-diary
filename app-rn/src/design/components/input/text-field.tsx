import { type Ref, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, StyleSheet, type TextInputProps, View } from 'react-native';

import { AppIcon, iconSizeBeside, iconWeightBeside } from '../../elements/app-icon';
import { hiddenFromReader } from '../../elements/hidden-from-reader';
import type { IconName } from '../../elements/icon-names';
import { InputTapRegion } from '../../elements/keyboard-dismiss';
import { FocusRing } from '../../interaction/focus-ring';
import { AppText } from '../../text/app-text';
import { AppTextInput, type TextInputHandle } from '../../text/app-text-input';
import { graphemeCount, takeGraphemes } from '../../text/graphemes';
import { useLineMetrics } from '../../text/line-metrics';
import { useTextScaler } from '../../text/text-scale';
import { useTheme } from '../../theme/theme';
import { iconSizes, radii, space } from '../../tokens/gen/tokens';
import { LiveAnnouncement } from '../feedback/live-announcement';

import { FieldErrorLine } from './field-error-line';

import type { SlotId } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';

/** 입력 칸의 치수(`text-field`). */
export const textField = {
  minHeight: 52,
  paddingX: space.s16,
  /** 글자가 커져 칸이 자랄 때 글 위아래에 지키는 거리. */
  textPaddingY: space.s8,
  fontSize: 17,
  iconGap: space.s12,
  clear: { target: 48, iconSize: iconSizes.s20 },
  labelGap: space.s8,
  errorGap: space.s8,
  counterGap: space.s4,
  errorBorder: 2,
  maxLines: 6,
  /** 여러 줄 칸의 안내 글이 감기는 줄 수. */
  placeholderLines: 2,
} as const;

type LineCount = 1 | 2 | 3 | 4 | 5 | 6;

/** 여러 줄 칸은 `maxLines`까지 자란 뒤 칸 안에서 스크롤합니다. 메일 칸은 한 줄입니다. */
type FieldKind =
  | { isEmail: true; maxLines?: 1; minLines?: 1 }
  | { isEmail?: false; maxLines?: LineCount; minLines?: LineCount };

export type TextFieldProps = FieldKind & {
  /** 칸 이름. `showsLabel`이 아니면 스크린리더만 읽습니다. */
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  /** 비었을 때 보이는 예시. */
  placeholder?: string | undefined;
  /** 눈에 보이는 글자 수의 상한. 있으면 아래에 글자 수를 보입니다. */
  maxLength?: number | undefined;
  /** 오류 테두리만 그립니다. 문구는 `input-step`이 보일 때 씁니다. */
  hasError?: boolean;
  /** 칸 아래에 보일 오류. `input-step` 안에서는 쓰지 않습니다. */
  errorText?: string | undefined;
  isDisabled?: boolean;
  leadingIcon?: IconName;
  showsLabel?: boolean;
  /** 키보드의 완료를 눌렀을 때. 여러 줄 칸은 줄을 바꾸므로 부르지 않습니다. */
  onSubmit?: (() => void) | undefined;
  slotId?: SlotId | undefined;
  errorSlotId?: SlotId | undefined;
  ref?: Ref<TextInputHandle>;
};

/** 글자 입력 칸(`text-field`). */
export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  maxLength,
  hasError = false,
  errorText,
  isDisabled = false,
  isEmail = false,
  maxLines = 1,
  minLines = 1,
  leadingIcon,
  showsLabel = false,
  onSubmit,
  slotId,
  errorSlotId,
  ref,
}: TextFieldProps) {
  const { colors } = useTheme();
  const input = useRef<TextInputHandle>(null);
  useImperativeHandle<TextInputHandle | null, TextInputHandle | null>(ref, () => input.current, []);
  const [isFocused, setIsFocused] = useState(false);
  const isMultiline = maxLines > 1;
  const { firstLineCenter, textPadding } = useFirstLine(isMultiline);
  const limit = useLimit(value, maxLength);
  const color = isDisabled ? colors.disabledFg : colors.textPrimary;

  return (
    <View>
      {showsLabel && (
        <AppText {...hiddenFromReader} type="labelMd" numberOfLines={1} style={styles.label}>
          {label}
        </AppText>
      )}
      <InputTapRegion>
        {/* 글줄만 입력 칸이므로 칸의 나머지를 눌러도 초점이 가게 합니다. */}
        <Pressable
          testID="text-field"
          accessible={false}
          // 완료를 누르면 Android가 초점을 이 상자로 옮겨 회색으로 덮습니다. 초점은 입력 칸만 받습니다.
          focusable={false}
          disabled={isDisabled}
          onPress={() => input.current?.focus()}
          style={[
            styles.container,
            isMultiline && styles.fromFirstLine,
            { backgroundColor: isDisabled ? colors.disabledBg : colors.bgSheet },
          ]}
        >
          {leadingIcon && (
            <LeadingIcon
              name={leadingIcon}
              color={isDisabled ? colors.disabledFg : colors.textSecondary}
              lineCenter={isMultiline ? firstLineCenter : undefined}
            />
          )}
          <AppTextInput
            ref={input}
            testID={slotId}
            type="bodyUi"
            size={textField.fontSize}
            color={color}
            accessibilityLabel={label}
            accessibilityState={{ disabled: isDisabled }}
            editable={!isDisabled}
            value={value}
            onChangeText={(text) => {
              onChangeText(limit.cut(text));
            }}
            {...(limit.codes !== undefined && { maxLength: limit.codes })}
            placeholder={placeholder}
            onFocus={() => {
              setIsFocused(true);
            }}
            onBlur={() => {
              setIsFocused(false);
            }}
            {...(isMultiline
              ? {
                  multiline: true,
                  minLines,
                  maxLines,
                  placeholderLines: textField.placeholderLines,
                }
              : singleLine(onSubmit))}
            {...(isEmail && email)}
            style={[styles.input, { marginVertical: textPadding }]}
          />
          {isFocused && value !== '' ? (
            <ClearButton
              onPress={() => {
                onChangeText('');
              }}
              lineCenter={isMultiline ? firstLineCenter : undefined}
            />
          ) : (
            <View style={styles.end} />
          )}
          <Border
            isFocused={isFocused}
            hasError={hasError || errorText !== undefined}
            isDisabled={isDisabled}
          />
        </Pressable>
      </InputTapRegion>
      {errorText !== undefined && (
        <LiveAnnouncement testID={errorSlotId} label={errorText} role="status" style={styles.error}>
          <FieldErrorLine text={errorText} />
        </LiveAnnouncement>
      )}
      {maxLength !== undefined && <Counter current={graphemeCount(value)} max={maxLength} />}
    </View>
  );
}

const singleLine = (onSubmit: (() => void) | undefined): TextInputProps => ({
  returnKeyType: 'done',
  ...(onSubmit && { onSubmitEditing: onSubmit }),
});

const email: TextInputProps = {
  keyboardType: 'email-address',
  autoComplete: 'email',
  autoCorrect: false,
  spellCheck: false,
};

/** 첫 줄의 자리. 한 줄 칸이든 여러 줄 칸이든 첫 줄은 최소 높이의 가운데입니다. */
function useFirstLine(isMultiline: boolean): { firstLineCenter: number; textPadding: number } {
  const { height } = useLineMetrics({ type: 'bodyUi', size: textField.fontSize });
  const firstLineCenter = Math.max(textField.minHeight / 2, textField.textPaddingY + height / 2);
  return {
    firstLineCenter,
    textPadding: isMultiline ? firstLineCenter - height / 2 : textField.textPaddingY,
  };
}

/**
 * 글자 수 상한. `AppTextInput`의 상한은 코드 수를 세므로 상한에 닿았을 때만 걸어 더 치지 못하게 하고, 한 번에
 * 넘게 붙여 넣은 글은 `cut`이 자릅니다. 이미 상한을 넘은 글은 자르지 않습니다.
 */
function useLimit(
  value: string,
  max: number | undefined,
): { codes: number | undefined; cut: (text: string) => string } {
  if (max === undefined) return { codes: undefined, cut: (text) => text };
  const count = graphemeCount(value);
  return {
    codes: count >= max ? value.length : undefined,
    cut: (text) => takeGraphemes(text, Math.max(max, count)),
  };
}

function LeadingIcon({
  name,
  color,
  lineCenter,
}: {
  name: IconName;
  color: string;
  /** 여러 줄 칸에서 첫 줄의 가운데. */
  lineCenter: number | undefined;
}) {
  const { type } = useTheme();
  const size = iconSizeBeside(textField.fontSize);
  const drawn = useTextScaler(true)(size);
  return (
    <View
      testID="text-field-icon"
      style={[
        styles.icon,
        lineCenter !== undefined && { marginTop: Math.max(0, lineCenter - drawn / 2) },
      ]}
    >
      <AppIcon
        name={name}
        size={size}
        scalesWithText
        weight={iconWeightBeside(type.bodyUi.fontWeight)}
        color={color}
      />
    </View>
  );
}

function ClearButton({
  onPress,
  lineCenter,
}: {
  onPress: () => void;
  lineCenter: number | undefined;
}) {
  const { colors } = useTheme();
  const { textFieldClear } = useMessages();
  const { target, iconSize } = textField.clear;
  return (
    <Pressable
      testID="text-field-clear"
      accessibilityRole="button"
      accessibilityLabel={textFieldClear}
      onPress={onPress}
      style={[styles.clear, lineCenter !== undefined && { marginTop: lineCenter - target / 2 }]}
    >
      <AppIcon name="xCircle" size={iconSize} color={colors.textSecondary} />
    </Pressable>
  );
}

function Border({
  isFocused,
  hasError,
  isDisabled,
}: {
  isFocused: boolean;
  hasError: boolean;
  isDisabled: boolean;
}) {
  const { colors } = useTheme();
  if (!hasError && !isDisabled) {
    return (
      <FocusRing
        testID="text-field-border"
        isFocused={isFocused}
        restsVisible
        borderRadius={radii.md}
      />
    );
  }
  return (
    <View
      testID="text-field-border"
      pointerEvents="none"
      style={[
        styles.border,
        hasError
          ? { borderWidth: textField.errorBorder, borderColor: colors.textPrimary }
          : { borderWidth: 1, borderColor: colors.line },
      ]}
    />
  );
}

function Counter({ current, max }: { current: number; max: number }) {
  const { colors } = useTheme();
  const { textFieldCounter } = useMessages();
  return (
    <AppText
      type="captionMd"
      color={colors.textSecondary}
      accessibilityLabel={textFieldCounter({ current, max })}
      style={styles.counter}
    >
      {`${String(current)}/${String(max)}`}
    </AppText>
  );
}

const { clear } = textField;

const styles = StyleSheet.create({
  label: { marginBottom: textField.labelGap },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: textField.minHeight,
    paddingLeft: textField.paddingX,
    borderRadius: radii.md,
  },
  fromFirstLine: { alignItems: 'flex-start' },
  icon: { marginRight: textField.iconGap },
  input: { flex: 1 },
  clear: {
    alignItems: 'center',
    justifyContent: 'center',
    width: clear.target,
    height: clear.target,
  },
  end: { width: textField.paddingX },
  border: { ...StyleSheet.absoluteFill, borderRadius: radii.md },
  error: { marginTop: textField.errorGap },
  counter: { marginTop: textField.counterGap, textAlign: 'right' },
});
