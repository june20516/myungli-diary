import { type ComponentRef, type Ref, useMemo, useState } from 'react';
import {
  Platform,
  type StyleProp,
  StyleSheet,
  TextInput,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '../theme/theme';
import type { TypeTokens } from '../tokens/gen/tokens';

import { useBoldText } from './bold-text';
import { useLineMetrics } from './line-metrics';
import { nativeFontStyle } from './native-font';

export type TextInputHandle = ComponentRef<typeof TextInput>;

export interface AppTextInputProps extends Omit<
  TextInputProps,
  'style' | 'allowFontScaling' | 'maxFontSizeMultiplier' | 'placeholderTextColor' | 'ref'
> {
  /** 글자 토큰. */
  type: keyof TypeTokens;
  /**
   * 더 칠 수 있는 길이(UTF-16). 원래 앱은 눈에 보이는 글자를 세므로, 이모지가 많은 글은 이보다 길 수 있습니다.
   */
  maxLength?: number;
  /** 여러 줄이면 비어 있을 때도 지키는 줄 수. 글이 길어지면 칸이 자랍니다. */
  minLines?: number;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<TextInputHandle> | undefined;
}

/**
 * 디자인 토큰으로 그리는 입력 칸. 바탕과 테두리는 없습니다. 글자 치수, 기기 글자 배율, 볼드체 텍스트는 `AppText`와
 * 같습니다.
 *
 * 글꼴에 없는 글자는 구간을 나눌 수 없어 OS가 고른 글꼴로 그립니다.
 */
export function AppTextInput({
  type,
  minLines = 1,
  style,
  ref,
  accessibilityLabel,
  maxLength,
  onChangeText,
  ...props
}: AppTextInputProps) {
  const theme = useTheme();
  const token = theme.type[type];
  const line = useLineMetrics({ type });
  const isBold = useBoldText();
  const color = theme.colors.textPrimary;
  const accent = theme.colors.actionPrimary;
  const font = useMemo(
    () =>
      nativeFontStyle(token.fontFamily, isBold ? '700' : token.fontWeight, {
        fontSize: line.fontSize,
        color,
      }),
    [token, isBold, line.fontSize, color],
  );
  const [typed, setTyped] = useState(props.defaultValue ?? '');
  const text = props.value ?? typed;
  // iOS의 여러 줄 칸은 글을 `value`로 되넘겨야 줄이 늘 때 높이를 다시 잽니다(RN).
  const growsByValue = Platform.OS === 'ios' && props.multiline === true;
  // iOS는 비어 있는 여러 줄 칸의 이름 뒤에 안내 글을 붙여 읽습니다. 이름이 안내 글이면 두 번 읽지 않게 뺍니다.
  const isNamedByPlaceholder =
    growsByValue && accessibilityLabel === props.placeholder && text === '';
  return (
    <TextInput
      ref={ref}
      {...(!isNamedByPlaceholder && { accessibilityLabel })}
      placeholderTextColor={theme.colors.textSecondary}
      // iOS는 이 색으로 커서도 그립니다.
      {...(Platform.OS === 'ios' ? { selectionColor: accent } : { cursorColor: accent })}
      // iOS에서 칸 안에서 시작한 끌기를 바깥 스크롤 뷰에 넘깁니다.
      rejectResponderTermination={false}
      // 칸이 글만큼 자라므로 안에서 스크롤하지 않습니다.
      {...(props.multiline && { scrollEnabled: false, textAlignVertical: 'top' })}
      {...props}
      {...(growsByValue && { value: text, defaultValue: undefined })}
      // 이미 상한을 넘은 글을 자르지 않고, 줄일 수 있게 둡니다.
      {...(maxLength !== undefined && { maxLength: Math.max(maxLength, text.length) })}
      onChangeText={(next) => {
        setTyped(next);
        onChangeText?.(next);
      }}
      allowFontScaling={false}
      style={[
        styles.base,
        font,
        {
          fontSize: line.fontSize,
          letterSpacing: token.letterSpacing,
          lineHeight: line.height,
          top: line.inputShift,
          minHeight: line.height * minLines,
          color,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: { padding: 0, includeFontPadding: false },
});
