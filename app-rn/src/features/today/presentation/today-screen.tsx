import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from 'zustand';

import { isLiked, type Reactions } from '../application/reactions';
import type { TodayContent } from '../application/today-content';

import { TodayBody } from './today-body';
import type { TodayExits } from './today-exits';
import { TodaySkeleton } from './today-skeleton';

import { appErrorOf } from '@/core/api/app-error';
import type { CalendarDate } from '@/core/clock/calendar-date';
import { useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { ShareButton } from '@/design/components/action/share-button';
import { type AsyncState, ScreenState } from '@/design/components/feedback/screen-state';
import { SeepPresence } from '@/design/components/feedback/seep-presence';
import { useToast } from '@/design/components/feedback/toast';
import { AppBar } from '@/design/components/frame/app-bar';
import { useTheme } from '@/design/theme/theme';
import { cssGradient } from '@/design/tokens/css-gradient';
import type { TodayScheduleSummary } from '@/features/schedule/model/day-schedules';

/** 오늘 탭의 첫 화면. 그날의 풀이를 보이고 깊이 시트, 일정, 일기로 잇습니다. */
export function TodayScreen({
  date,
  state,
  onRetry,
  reactions,
  ...body
}: {
  date: CalendarDate;
  state: AsyncState<TodayContent>;
  onRetry: () => unknown;
  reactions: Reactions;
  schedule: TodayScheduleSummary | null;
  exits: TodayExits;
}) {
  const messages = useMessages();
  const { gradients } = useTheme();
  const { top } = useSafeAreaInsets();
  const showToast = useToast();
  const likes = useStore(reactions.store);

  const showError = (error: unknown) => {
    showToast(errorMessage(messages, appErrorOf(error)));
  };

  return (
    <View
      testID="today"
      style={[styles.fill, { paddingTop: top, backgroundImage: cssGradient(gradients.today) }]}
    >
      <AppBar
        title={messages.todayBarTitle}
        titleSlotId="today.bar.title"
        trailing={
          <SeepPresence present={state.data !== undefined}>
            <ShareButton
              variant="icon"
              label={messages.shareLabel}
              onPress={() => void body.exits.sharePreview()}
              testID="today.share"
            />
          </SeepPresence>
        }
      />
      <ScreenState
        state={state}
        onRetry={onRetry}
        skeleton={<TodaySkeleton date={date} />}
        isStale={({ view }) => view.stale}
        onStaleError={showError}
        dataWithNotice={(content, notice) => {
          const { head } = content.view.response.fortune;
          return (
            <TodayBody
              {...body}
              content={content}
              notice={notice}
              isLiked={isLiked(likes, content.date, head)}
              onToggleLike={() => {
                reactions.toggle(content.date, head).catch(showError);
              }}
            />
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
