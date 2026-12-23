import { StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { space } from '../../tokens/gen/tokens';
import { SkeletonTextLines } from '../feedback/skeleton';

import { type CalendarDate, partsOfDate } from '@/core/clock/calendar-date';
import { formatMonthAndWeekday } from '@/core/l10n/date-format';
import { useLanguage } from '@/core/l10n/messages-context';
import type { GanjiText } from '@/core/l10n/saju-labels';

/** 날짜 블록의 치수(`date-block` `parts`). */
export const dateBlock = {
  gap: space.s12,
  day: { size: 44, weight: '700', lineRatio: 1 },
  iljinGap: space.s2,
  iljinSkeletonWidth: 64,
} as const;

/** 일기 쓰기 맨 위의 큰 날짜(`date-block`, V82). 일 숫자 옆에 월과 요일, 일진 두 줄을 둡니다. */
export function DateBlock({
  date,
  iljin,
}: {
  date: CalendarDate;
  /** 없으면 줄을 그리지 않습니다. */
  iljin?: GanjiText | 'loading' | undefined;
}) {
  const { colors } = useTheme();
  const parts = partsOfDate(date);
  const day = String(parts.day);
  const monthAndWeekday = formatMonthAndWeekday(useLanguage(), parts);
  const spoken = [`${monthAndWeekday} ${day}`];
  if (typeof iljin === 'object') spoken.push(iljin.spoken);
  return (
    <View accessible role="heading" accessibilityLabel={spoken.join(', ')} style={styles.block}>
      <View {...hiddenFromReader} style={styles.row}>
        <AppText type="bodyUi" {...dateBlock.day} style={styles.day}>
          {day}
        </AppText>
        <View style={styles.side}>
          <AppText type="labelLg">{monthAndWeekday}</AppText>
          {iljin !== undefined && (
            <View style={styles.iljin}>
              {iljin === 'loading' ? (
                <View style={{ width: dateBlock.iljinSkeletonWidth }}>
                  <SkeletonTextLines type="captionMd" width={1} />
                </View>
              ) : (
                <AppText type="captionMd" color={colors.textSecondary} hanjaFallback>
                  {iljin.shown}
                </AppText>
              )}
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // 글만큼만 넓은 자리에 놓여도 화면을 넘지 않고 줄을 바꿉니다.
  block: { maxWidth: '100%' },
  row: { flexDirection: 'row', alignItems: 'center', gap: dateBlock.gap },
  day: { fontVariant: ['tabular-nums'] },
  side: { flexShrink: 1 },
  iljin: { marginTop: dateBlock.iljinGap },
});
