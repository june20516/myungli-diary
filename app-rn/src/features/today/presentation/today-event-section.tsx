import { TodayCardSection } from './today-section';

import { useMessages } from '@/core/l10n/messages-context';
import { EventsPastRow, EventSummaryRow } from '@/design/components/calendar/event-row';
import { SeepPresence } from '@/design/components/feedback/seep-presence';
import { useLastDefined } from '@/design/components/feedback/use-last-defined';
import type { TodayScheduleSummary } from '@/features/schedule/model/day-schedules';

/**
 * 오늘 일정 한 줄(A35, A114). 일정이 없거나 받지 못하면 섹션째 없습니다. 화면을 연 뒤에 온 것만 스며 나타나고,
 * 사라지는 동안에는 마지막 내용을 보입니다.
 */
export function TodayEventSection({
  summary,
  onPress,
}: {
  summary: TodayScheduleSummary | null;
  onPress: () => void;
}) {
  const { todayEventTitle } = useMessages();
  const shown = useLastDefined(summary ?? undefined);
  return (
    <SeepPresence present={summary !== null} animateInitial={false}>
      {shown && (
        <TodayCardSection title={todayEventTitle} titleSlotId="today.event.title">
          <SummaryRow summary={shown} onPress={onPress} />
        </TodayCardSection>
      )}
    </SeepPresence>
  );
}

function SummaryRow({ summary, onPress }: { summary: TodayScheduleSummary; onPress: () => void }) {
  const { todayEventSummaryAllPast } = useMessages();
  const row = { onPress, testID: 'today.event.summary' };
  if (summary.status === 'allPast') {
    return <EventsPastRow {...row} sentence={todayEventSummaryAllPast({ count: summary.count })} />;
  }
  return <EventSummaryRow {...row} {...summary} time={summary.time ?? undefined} />;
}
