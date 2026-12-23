import { type ComponentRef, type Ref, useMemo, useState } from 'react';
import {
  Platform,
  type StyleProp,
  StyleSheet,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native';

import { hiddenFromReader } from '../elements/hidden-from-reader';
import { useTheme } from '../theme/theme';
import type { TypeTokens } from '../tokens/gen/tokens';

import { AppText } from './app-text';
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
  /** 토큰과 다른 글자 크기. 줄 높이는 토큰의 비율을 지킵니다. */
  size?: number;
  /** 없으면 본문색입니다. */
  color?: string;
  /**
   * 더 칠 수 있는 길이(UTF-16). 원래 앱은 눈에 보이는 글자를 세므로, 이모지가 많은 글은 이보다 길 수 있습니다.
   */
  maxLength?: number | undefined;
  /** 여러 줄이면 비어 있을 때도 지키는 줄 수. 글이 길어지면 칸이 자랍니다. */
  minLines?: number;
  /** 칸이 자라는 줄 수의 상한. 넘으면 칸 안에서 스크롤합니다. 없으면 끝없이 자랍니다. */
  maxLines?: number;
  /** 여러 줄 칸에서 안내 글이 감기는 줄 수의 상한. */
  placeholderLines?: number;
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
  size,
  color: ownColor,
  minLines = 1,
  maxLines,
  placeholderLines,
  style,
  ref,
  accessibilityLabel,
  maxLength,
  onChangeText,
  ...props
}: AppTextInputProps) {
  const theme = useTheme();
  const token = theme.type[type];
  const line = useLineMetrics({ type, size });
  const isBold = useBoldText();
  const color = ownColor ?? theme.colors.textPrimary;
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
  // iOS의 한 줄 칸은 줄 높이를 주면 친 글만 안내 글보다 아래에 그립니다. 빼면 둘 다 칸 가운데에 옵니다.
  const isCentered = Platform.OS === 'ios' && props.multiline !== true;
  // 여러 줄 칸의 안내 글은 직접 그립니다. Android는 줄 높이를 쓰지 않고, 두 플랫폼 모두 줄 수를 제한하지 못합니다.
  const drawsPlaceholder = props.multiline === true;
  const input = (
    <TextInput
      ref={ref}
      {...(!isNamedByPlaceholder && { accessibilityLabel })}
      placeholderTextColor={drawsPlaceholder ? 'transparent' : theme.colors.textSecondary}
      // iOS는 이 색으로 커서도 그립니다.
      {...(Platform.OS === 'ios' ? { selectionColor: accent } : { cursorColor: accent })}
      // iOS에서 칸 안에서 시작한 끌기를 바깥 스크롤 뷰에 넘깁니다.
      rejectResponderTermination={false}
      // 끝없이 자라는 칸은 안에서 스크롤하지 않습니다.
      {...(props.multiline && {
        scrollEnabled: maxLines !== undefined,
        textAlignVertical: 'top',
      })}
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
          ...(!isCentered && { lineHeight: line.height }),
          top: isCentered ? line.shift : line.inputShift,
          minHeight: line.height * minLines,
          maxHeight: maxLines === undefined ? undefined : line.height * maxLines,
          color,
        },
        !drawsPlaceholder && style,
      ]}
    />
  );
  if (!drawsPlaceholder) return input;
  return (
    <View style={style}>
      {input}
      {text === '' && (
        <View {...hiddenFromReader} pointerEvents="none" style={StyleSheet.absoluteFill}>
          <AppText
            {...(placeholderLines !== undefined && { numberOfLines: placeholderLines })}
            type={type}
            color={theme.colors.textSecondary}
            {...(size !== undefined && { size })}
          >
            {props.placeholder}
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { padding: 0, includeFontPadding: false },
});
