import { type ComponentProps, useRef } from 'react';
import { ScrollView, type ScrollViewInstance, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isCalendarOutOfRange } from '../data/calendar-repository';

import { appErrorOf } from '@/core/api/app-error';
import { useMessages } from '@/core/l10n/messages-context';
import { CalendarLegend } from '@/design/components/calendar/calendar-legend';
import { CalendarMonthView } from '@/design/components/calendar/calendar-month';
import { ErrorState } from '@/design/components/feedback/error-state';
import { NoticeBanner } from '@/design/components/feedback/notice-banner';
import { AppBar } from '@/design/components/frame/app-bar';
import type { SheetPress } from '@/design/elements/open-ring';
import { useStickToEnd } from '@/design/interaction/use-stick-to-end';
import { space } from '@/design/tokens/gen/tokens';

/**
 * 달력 탭의 첫 화면. 한 달 격자에 길흉, 음력, 절기, 일기 도장, 일정 점을 보입니다.
 *
 * 받지 못해도 격자와 달 넘기기는 그대로 쓰고, 오류는 작은 화면에서도 보이게 격자 위에 둡니다.
 */
export function CalendarScreen({
  failure,
  isOffline,
  onRetry,
  onAddEvent,
  onRulePress,
  ...month
}: {
  /** 보일 값 없이 달을 받지 못한 오류. */
  failure: Error | null;
  /** 받아 둔 값을 보이는 중인지. */
  isOffline: boolean;
  onRetry: () => void;
  /** 고른 날의 새 일정을 엽니다. */
  onAddEvent: () => void;
  /** 색 규칙 시트를 엽니다. */
  onRulePress: SheetPress;
} & ComponentProps<typeof CalendarMonthView>) {
  const messages = useMessages();
  const { top, bottom } = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const stick = useStickToEnd(scroll);
  return (
    <View testID="calendar" style={[styles.fill, { paddingTop: top }]}>
      <AppBar
        title={messages.calendarBarTitle}
        titleSlotId="calendar.bar.title"
        actions={[{ icon: 'plus', label: messages.daySheetEventAdd, onPress: onAddEvent }]}
      />
      <ScrollView
        ref={scroll}
        {...stick}
        showsVerticalScrollIndicator={false}
        testID="calendar.scroll"
        style={styles.fill}
        contentContainerStyle={[styles.content, { paddingBottom: bottom + space.s32 }]}
      >
        <NoticeBanner variant="offline" message={messages.noticeOffline} present={isOffline} />
        {failure && (
          <View style={styles.error}>
            <ErrorState
              error={appErrorOf(failure)}
              isInline
              // 범위 밖 달은 다시 받아도 같은 답입니다(A44).
              onRetry={isCalendarOutOfRange(failure) ? undefined : onRetry}
            />
          </View>
        )}
        <CalendarMonthView {...month} />
        <CalendarLegend onRulePress={onRulePress} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: space.s20, paddingTop: space.s8 },
  error: { marginBottom: space.s24 },
});
