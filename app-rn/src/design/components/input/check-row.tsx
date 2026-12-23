import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Path } from 'react-native-svg';

import { Vector } from '../../elements/vector';
import { seep } from '../../interaction/frames';
import { haptics } from '../../interaction/haptics';
import { verticalHitSlop } from '../../interaction/hit-slop';
import { InkPressable } from '../../interaction/ink-pressable';
import { linearTiming } from '../../interaction/linear-timing';
import { useMotionPrefs } from '../../interaction/motion-prefs';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { motion, radii, space } from '../../tokens/gen/tokens';

import type { SlotId } from '@/core/ia/ia';

/** 체크 줄의 치수(`check-row`). */
export const checkRow = {
  box: { size: 24, border: 1.5 },
  gap: space.s12,
  cardPadding: space.s16,
  cardMarginBottom: space.s8,
  inlineMinHeight: 44,
  minTarget: 48,
} as const;

/** 체크 표시(한 변 24)와 그 길이. */
const CHECK_PATH = 'M5.76 12.48 L10.32 16.8 L18.24 7.68';
const CHECK_LENGTH = Math.hypot(4.56, 4.32) + Math.hypot(7.92, 9.12);

/** 체크를 `drawn`(0~1)만큼 그은 선. */
export function checkStroke(drawn: number): { strokeDashoffset: number; strokeOpacity: number } {
  'worklet';
  return {
    strokeDashoffset: CHECK_LENGTH * (1 - seep(drawn)),
    // 끝이 둥글어 길이가 0이어도 점이 남으므로 감춥니다.
    strokeOpacity: drawn > 0 ? 1 : 0,
  };
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface CheckRowProps {
  label: string;
  isChecked: boolean;
  /** 없으면 켜고 끌 수 없습니다. */
  onChange?: ((isChecked: boolean) => void) | undefined;
  /** 한 슬롯을 여러 줄이 나눠 쓰면 뒤에 이름을 붙입니다. 예: `consent.required.label.terms` */
  slotId?: SlotId | `${SlotId}.${string}` | undefined;
}

/** 동의 항목 한 줄(`check-row`의 `card`). '보기'는 따로 눌리는 링크이고 체크를 바꾸지 않습니다. */
export function CheckCard({
  view,
  ...row
}: CheckRowProps & {
  view?: { label: string; onPress: () => void; slotId?: SlotId } | undefined;
}) {
  const { colors } = useTheme();
  return (
    <View testID="check-row" style={[styles.card, { backgroundColor: colors.bgSheet }]}>
      <CheckTarget {...row} isCard />
      {view && <ViewLink {...view} />}
    </View>
  );
}

/** 다른 입력 아래에 붙는 체크 하나(`check-row`의 `inline`, 태어난 시간의 "모름"). 바탕이 없습니다. */
export const InlineCheck = (props: CheckRowProps) => <CheckTarget {...props} isCard={false} />;

function CheckTarget({
  label,
  isChecked,
  onChange,
  slotId,
  isCard,
}: CheckRowProps & { isCard: boolean }) {
  const { colors } = useTheme();
  const isEnabled = onChange !== undefined;
  const labelColor = isEnabled ? colors.textPrimary : colors.disabledFg;
  return (
    <InkPressable
      testID={slotId}
      onPress={() => {
        haptics.selection();
        onChange?.(!isChecked);
      }}
      disabled={!isEnabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: isChecked, disabled: !isEnabled }}
      accessibilityLabel={label}
      {...(!isCard && { hitSlop: verticalHitSlop(checkRow.inlineMinHeight, checkRow.minTarget) })}
      inkColor={labelColor}
      borderRadius={radii.md}
      style={[styles.row, isCard ? styles.cardRow : styles.inlineRow]}
    >
      <CheckBox isChecked={isChecked} isEnabled={isEnabled} />
      <AppText type="bodyUi" color={labelColor} style={styles.label}>
        {label}
      </AppText>
    </InkPressable>
  );
}

/** 체크 상자. 켜면 체크가 그어지고, 끄면 되짚어 지워진 뒤 바탕이 빠집니다. */
function CheckBox({ isChecked, isEnabled }: { isChecked: boolean; isEnabled: boolean }) {
  const { colors } = useTheme();
  const { reduceMotion } = useMotionPrefs();
  const drawn = useSharedValue(isChecked ? 1 : 0);
  useEffect(() => {
    const end = isChecked ? 1 : 0;
    const rest = Math.abs(end - drawn.value);
    drawn.value = withTiming(end, linearTiming(reduceMotion ? 0 : motion.short * rest));
  }, [isChecked, reduceMotion, drawn]);

  // 고를 수 없을 때는 눌릴 것처럼 보이지 않게 상자의 색도 뺍니다.
  const fill = isEnabled ? colors.actionPrimary : colors.disabledFg;
  const box = useAnimatedStyle(() => {
    const isFilled = isChecked || drawn.value > 0;
    return {
      backgroundColor: isFilled ? fill : 'transparent',
      borderColor: isFilled ? fill : colors.line,
    };
  });
  const stroke = useAnimatedProps(() => checkStroke(drawn.value));
  return (
    <View style={styles.box}>
      <Animated.View testID="check-row-box" style={[styles.boxShape, box]} />
      <Vector width={checkRow.box.size} height={checkRow.box.size} viewBox="0 0 24 24">
        <AnimatedPath
          testID="check-row-mark"
          animatedProps={stroke}
          d={CHECK_PATH}
          fill="none"
          stroke={colors.actionOnPrimary}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={[CHECK_LENGTH, CHECK_LENGTH]}
        />
      </Vector>
    </View>
  );
}

function ViewLink({
  label,
  onPress,
  slotId,
}: {
  label: string;
  onPress: () => void;
  slotId?: SlotId | undefined;
}) {
  const { colors } = useTheme();
  return (
    <InkPressable
      testID={slotId}
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={label}
      inkColor={colors.actionPrimary}
      borderRadius={radii.sm}
      style={styles.view}
    >
      <AppText type="labelMd" color={colors.actionPrimary}>
        {label}
      </AppText>
    </InkPressable>
  );
}

const { box, minTarget } = checkRow;

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: checkRow.cardMarginBottom,
    borderRadius: radii.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: checkRow.gap },
  cardRow: { flex: 1, padding: checkRow.cardPadding },
  inlineRow: { minHeight: checkRow.inlineMinHeight },
  label: { flex: 1 },
  box: { width: box.size, height: box.size },
  boxShape: {
    ...StyleSheet.absoluteFill,
    borderWidth: box.border,
    borderRadius: radii.sm,
  },
  view: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: minTarget,
    minHeight: minTarget,
    marginRight: space.s4,
    paddingHorizontal: space.s12,
  },
});
