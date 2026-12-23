import type { ReactNode, Ref } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { openRing, type SheetPress, useSheetOpen } from '../../elements/open-ring';
import { type HitSlop, verticalHitSlop } from '../../interaction/hit-slop';
import { InkPressable, type ViewHandle } from '../../interaction/ink-pressable';
import { useIsGlintShape } from '../../interaction/unlock-glint';
import { AppText, type AppTextProps } from '../../text/app-text';
import { ClippedLines } from '../../text/clipped-lines';
import { type LineStyle, useLineMetrics } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';
import { radii } from '../../tokens/gen/tokens';

import { useMessages } from '@/core/l10n/messages-context';

/** 칩의 좌우 안쪽 여백. 문장 안(`inline`)과 표 행 머리나 십성 줄(`label`)이 다릅니다. */
export const termPadding = { inline: 3, label: 4 } as const;

export interface TermTokenProps extends LineStyle {
  /** 보이는 용어. 풀이를 찾는 키가 아닙니다. */
  label: string;
  /** 풀이 시트를 엽니다. */
  onPress: SheetPress;
  weight?: AppTextProps['weight'];
  textAlign?: 'left' | 'center' | 'right';
  /** 최대 줄 수. 넘치는 줄은 말줄임 없이 잘립니다. */
  maxLines?: number;
}

/**
 * 누르면 풀이 시트가 열리는 명리 용어(`term-token`). 표 행 머리와 십성 줄에는 `label`, 글줄에 홀로 놓을 때는
 * `inline`입니다. 문장 안의 용어는 `RenderedTextView`가 그립니다.
 */
export function TermToken({
  variant = 'label',
  label,
  onPress,
  type = 'captionMd',
  size,
  hitSlop,
  ...text
}: Omit<TermTokenProps, 'type'> &
  Partial<Pick<TermTokenProps, 'type'>> & {
    variant?: keyof typeof termPadding;
    /** 누르는 자리를 넓힐 거리. 없으면 위아래 44까지입니다. */
    hitSlop?: HitSlop | undefined;
  }) {
  const { height } = useLineMetrics({ type, size });
  return (
    <TermPressable spokenTerm={label} onPress={onPress} height={height} hitSlop={hitSlop}>
      <TermChip variant={variant} label={label} type={type} size={size} {...text} />
    </TermPressable>
  );
}

/** 용어 칩의 모습. 누름은 `TermPressable`이 맡습니다. */
export function TermChip({
  variant,
  label,
  type,
  size,
  weight,
  textAlign,
  maxLines,
  hanjaFallback,
  ref,
}: Omit<TermTokenProps, 'onPress'> & {
  variant: keyof typeof termPadding;
  hanjaFallback?: boolean | undefined;
  ref?: Ref<ViewHandle>;
}) {
  const { colors } = useTheme();
  // 반짝임 띠는 글자에만 듭니다.
  const backgroundColor = useIsGlintShape() ? undefined : colors.termBg;
  const text = (
    <AppText
      type={type}
      color={colors.termFg}
      keepAll
      style={{ textAlign }}
      {...(size !== undefined && { size })}
      {...(weight !== undefined && { weight })}
      {...(hanjaFallback !== undefined && { hanjaFallback })}
    >
      {label}
    </AppText>
  );
  return (
    <View
      ref={ref}
      testID="term-chip"
      style={[styles.chip, { backgroundColor, paddingHorizontal: termPadding[variant] }]}
    >
      {maxLines === undefined ? (
        text
      ) : (
        <ClippedLines type={type} size={size} lines={maxLines}>
          {text}
        </ClippedLines>
      )}
    </View>
  );
}

/** 용어를 누르는 자리. 낮은 글자도 위아래 44까지 눌리고, 연 시트가 열린 동안 테두리를 두릅니다(V129). */
export function TermPressable({
  spokenTerm,
  onPress,
  height,
  hitSlop = verticalHitSlop(height),
  style,
  children,
}: {
  /** 스크린리더가 읽는 용어. 붙은 조사까지 한 번에 읽습니다. */
  spokenTerm: string;
  onPress: SheetPress;
  /** 놓인 높이. */
  height: number;
  hitSlop?: HitSlop | undefined;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  const { termTokenSemantics } = useMessages();
  const { isOpen, press } = useSheetOpen(onPress);
  return (
    <InkPressable
      accessibilityLabel={termTokenSemantics({ term: spokenTerm })}
      onPress={press}
      hitSlop={hitSlop}
      inkColor={colors.termFg}
      borderRadius={radii.xs}
      style={style}
    >
      {children}
      {isOpen && (
        <View
          testID="term-open-ring"
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.chip, openRing(colors)]}
        />
      )}
    </InkPressable>
  );
}

const styles = StyleSheet.create({ chip: { flexShrink: 1, borderRadius: radii.xs } });
