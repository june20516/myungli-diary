import { StyleSheet, View } from 'react-native';

import { openRing, type SheetPress, useSheetOpen } from '../../elements/open-ring';
import { MIN_TARGET, verticalHitSlop } from '../../interaction/hit-slop';
import { InkPressable } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { useLineMetrics } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';

import { dayLuckColors } from './day-cell';

import { useMessages } from '@/core/l10n/messages-context';

/** 색 견본 한 변. */
export const LEGEND_SWATCH_SIZE = 10;

/** 범례의 차례. 채우지 않는 무난한 날은 견본이 바탕과 같아 두지 않습니다. */
export const legendLevels = ['great', 'good', 'caution'] as const;

/** 달 격자 아래 범례와 규칙 입구(`calendar-month` `legend`, `ruleEntry`). 날짜 고르기에는 두지 않습니다. */
export function CalendarLegend({
  onRulePress,
}: {
  /** 색 규칙 시트를 엽니다. */
  onRulePress: SheetPress;
}) {
  const { colors } = useTheme();
  const { calendarLegendBodyVeryGood, calendarLegendBodyGood, calendarLegendBodyCaution } =
    useMessages();
  const names = {
    great: calendarLegendBodyVeryGood,
    good: calendarLegendBodyGood,
    caution: calendarLegendBodyCaution,
  };
  return (
    <View>
      <View testID="calendar.legend.body" style={styles.legend}>
        {legendLevels.map((level) => (
          <View key={level} style={styles.item}>
            <View
              testID={`legend-${level}`}
              style={[styles.swatch, { backgroundColor: dayLuckColors(colors)[level] }]}
            />
            <AppText type="captionMd" color={colors.textSecondary}>
              {names[level]}
            </AppText>
          </View>
        ))}
      </View>
      <RuleEntry onPress={onRulePress} />
    </View>
  );
}

/** 색 규칙 시트로 가는 칩. 시트가 열린 동안 테두리를 두릅니다(V129). */
function RuleEntry({ onPress }: { onPress: SheetPress }) {
  const { colors } = useTheme();
  const { calendarLegendRuleLink } = useMessages();
  const { isOpen, press } = useSheetOpen(onPress);
  const height = useLineMetrics({ type: 'labelMd' }).height + space.s4 * 2;
  const slop = verticalHitSlop(height, MIN_TARGET);
  return (
    <InkPressable
      testID="calendar.legend.rule-link"
      accessibilityLabel={calendarLegendRuleLink}
      onPress={press}
      hitSlop={slop}
      inkColor={colors.termFg}
      borderRadius={radii.xs}
      // 아래로 넓힌 누름 자리만큼 비워 둡니다.
      style={[styles.entry, { marginBottom: slop.bottom, backgroundColor: colors.termBg }]}
    >
      <AppText type="labelMd" color={colors.termFg}>
        {calendarLegendRuleLink}
      </AppText>
      {isOpen && <View testID="rule-open-ring" style={[styles.ring, openRing(colors)]} />}
    </InkPressable>
  );
}

const styles = StyleSheet.create({
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: space.s12,
    rowGap: space.s4,
    marginTop: space.s16,
  },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.s4 },
  swatch: { width: LEGEND_SWATCH_SIZE, height: LEGEND_SWATCH_SIZE, borderRadius: radii.xs },
  entry: {
    alignSelf: 'flex-start',
    marginTop: space.s12,
    paddingHorizontal: space.s8,
    paddingVertical: space.s4,
    borderRadius: radii.xs,
  },
  ring: { ...StyleSheet.absoluteFill, borderRadius: radii.xs },
});
