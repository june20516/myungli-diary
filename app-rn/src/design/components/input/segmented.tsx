import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ReaderGroupName } from '../../elements/reader-group';
import { haptics } from '../../interaction/haptics';
import { verticalHitSlop } from '../../interaction/hit-slop';
import { InkPressable } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';

import { SelectionMark, type SelectionOrigin } from './selection-mark';

import type { SlotId } from '@/core/ia/ia';

/** 나눔 단추의 치수(`segmented`). */
export const segmented = {
  trackHeight: 40,
  /** 트랙과 선택 표시 사이. */
  inset: 3,
  labelPadding: { x: space.s12, y: space.s4 },
} as const;

export interface SegmentedItem<T> {
  readonly value: T;
  /** 한 줄입니다. 줄이거나 자르지 않으므로 문구를 짧게 정합니다. */
  readonly label: string;
}

type Items<T> = readonly [SegmentedItem<T>, SegmentedItem<T>, ...SegmentedItem<T>[]];

/**
 * 두 개에서 네 개 가운데 하나 고르기(`segmented`). 항목의 너비는 같습니다.
 *
 * `selected`가 null이면 아직 고르지 않은 상태입니다.
 */
export function Segmented<T extends string | number | boolean>({
  items,
  selected,
  onChange,
  label,
  slotId,
}: {
  items: Items<T>;
  selected: T | null;
  /** 없으면 고를 수 없습니다. */
  onChange?: ((value: T) => void) | undefined;
  /** 무엇을 고르는지. 스크린리더가 읽는 묶음 이름입니다. */
  label: string;
  slotId?: SlotId | undefined;
}) {
  const { colors } = useTheme();
  const index = selected === null ? null : items.findIndex(({ value }) => value === selected);
  const previous = usePreviousChoice(index);
  const originOf = (item: number): SelectionOrigin =>
    previous === null ? 'first' : (Math.sign(previous - item) as -1 | 0 | 1);
  return (
    <View testID={slotId} role="radiogroup" style={styles.track}>
      <ReaderGroupName label={label} />
      <View
        testID="segmented-track"
        style={[styles.trackShape, { backgroundColor: colors.bgSheet, borderColor: colors.line }]}
      />
      {items.map((item, i) => (
        <Segment
          key={item.label}
          label={item.label}
          isSelected={i === index}
          from={originOf(i)}
          onPress={
            onChange &&
            (() => {
              if (i === index) return;
              haptics.selection();
              onChange(item.value);
            })
          }
        />
      ))}
    </View>
  );
}

/** 바로 전에 고른 자리. 아직 고르지 않았던 것이면 null입니다. */
function usePreviousChoice(index: number | null): number | null {
  const [choice, setChoice] = useState({ index, previous: index });
  if (choice.index !== index) setChoice({ index, previous: choice.index });
  return choice.previous;
}

function Segment({
  label,
  isSelected,
  from,
  onPress,
}: {
  label: string;
  isSelected: boolean;
  from: SelectionOrigin;
  onPress: (() => void) | undefined;
}) {
  const { colors } = useTheme();
  const isEnabled = onPress !== undefined;
  const selectedColor = isSelected ? colors.actionOnPrimary : colors.textSecondary;
  const labelColor = isEnabled ? selectedColor : colors.disabledFg;
  return (
    <InkPressable
      onPress={onPress}
      disabled={!isEnabled}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected, disabled: !isEnabled }}
      accessibilityLabel={label}
      hitSlop={verticalHitSlop(segmented.trackHeight)}
      inkColor={labelColor}
      borderRadius={radii.full}
      style={styles.segment}
    >
      <View style={styles.inside}>
        <SelectionMark testID="segmented-indicator" isSelected={isSelected} from={from}>
          {/* 고를 수 없을 때는 눌릴 것처럼 보이지 않게 표시의 색도 뺍니다. */}
          <View
            style={[
              styles.pill,
              { backgroundColor: isEnabled ? colors.actionPrimary : colors.disabledBg },
            ]}
          />
        </SelectionMark>
        {/* iOS는 글자를 여백 끝에서 자르므로, 여백은 글자 바깥에 둡니다. */}
        <View testID="segmented-label" style={styles.labelBox}>
          <AppText
            type="labelLg"
            color={labelColor}
            numberOfLines={1}
            ellipsizeMode="clip"
            style={styles.label}
          >
            {label}
          </AppText>
        </View>
      </View>
    </InkPressable>
  );
}

const { trackHeight, inset, labelPadding } = segmented;

const styles = StyleSheet.create({
  track: { flexDirection: 'row', paddingHorizontal: inset },
  trackShape: { ...StyleSheet.absoluteFill, borderWidth: 1, borderRadius: radii.full },
  segment: { flex: 1, minHeight: trackHeight, paddingVertical: inset },
  inside: { flexGrow: 1, justifyContent: 'center' },
  pill: { flex: 1, borderRadius: radii.full },
  labelBox: { paddingHorizontal: labelPadding.x, paddingVertical: labelPadding.y },
  label: { textAlign: 'center' },
});
