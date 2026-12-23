import { View } from 'react-native';

import { Box, noop, story } from '../../story';

import { useMessages } from '@/core/l10n/messages-context';
import {
  EventListEmpty,
  EventListRow,
  EventsPastRow,
  EventSummaryRow,
} from '@/design/components/calendar/event-row';

export default { title: '달력/event-row' };

const WIDTH = 340;
const LONG_TITLE = '분기 회고와 다음 분기 계획을 함께 정리하는 긴 이름의 회의';

function Summaries() {
  const messages = useMessages();
  return (
    <Box width={WIDTH}>
      <View style={{ gap: 8 }}>
        <EventSummaryRow status="inProgress" title="가족 여행" onPress={noop} />
        <EventSummaryRow
          status="next"
          time="14:00"
          title="치과 예약"
          moreCount={2}
          onPress={noop}
        />
        <EventSummaryRow
          status="next"
          time="09:30"
          title={LONG_TITLE}
          moreCount={1}
          onPress={noop}
        />
        <EventsPastRow sentence={messages.todayEventSummaryAllPast({ count: 3 })} onPress={noop} />
      </View>
    </Box>
  );
}

const Empty = () => <EventListEmpty message={useMessages().daySheetEventEmpty} />;

export const Summary = story('summary', () => <Summaries />);
export const List = story('list', () => (
  <Box width={WIDTH}>
    <EventListRow title="가족 여행" onPress={noop} />
    <EventListRow time="09:30" title={LONG_TITLE} onPress={noop} />
    <EventListRow time="14:00" title="치과 예약" showsDivider={false} onPress={noop} />
  </Box>
));
export const EmptyList = story('list 빈 목록', () => (
  <Box width={WIDTH}>
    <Empty />
  </Box>
));
