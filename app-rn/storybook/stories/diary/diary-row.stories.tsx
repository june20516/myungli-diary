import { View } from 'react-native';

import { Box, noop, story } from '../../story';

import { dayKind, entries, LONG_EXCERPT, manyTags, tags } from './sample';

import { calendarDate } from '@/core/clock/calendar-date';
import { DiaryEntries, DiaryEntriesSkeleton } from '@/design/components/diary/diary-entries';
import {
  DiaryDayGroup,
  DiaryMonthHeader,
  DiaryRow,
  DiaryRowSkeleton,
} from '@/design/components/diary/diary-row';

export default { title: '일기/diary-row' };

const october = (day: number) => calendarDate(2026, 10, day);

export const List = story('목록', () => (
  <Box>
    <DiaryMonthHeader label="2026년 10월" />
    <View style={{ marginTop: 12, marginBottom: 24 }}>
      <DiaryRow
        date={october(12)}
        excerpt={LONG_EXCERPT}
        dayKind={dayKind}
        tags={tags}
        onPress={noop}
      />
      <DiaryRow
        date={october(10)}
        excerpt="여러 기운이 겹친 날이었다."
        dayKind={dayKind}
        tags={manyTags}
        onPress={noop}
      />
      <DiaryRow
        date={october(8)}
        excerpt="아침 공기가 갑자기 차가워졌다."
        dayKind="loading"
        onPress={noop}
      />
      <DiaryRow date={october(2)} excerpt="회의에서 의견이 엇갈렸다." isLast onPress={noop} />
    </View>
    <DiaryRowSkeleton />
  </Box>
));

export const DayGroup = story('같은 날 여러 편(묶음 카드)', () => (
  <Box>
    <DiaryDayGroup date={october(12)} dayKind={dayKind} entries={entries} tags={manyTags} />
    <DiaryRow date={october(8)} excerpt="아침 공기가 갑자기 차가워졌다." isLast onPress={noop} />
  </Box>
));

export const EntriesOnCard = story('entries(오늘 바탕)', () => (
  <Box>
    <DiaryEntries entries={entries} surface="card" />
  </Box>
));

export const EntriesPlain = story('entries(그날 시트 plain)', () => (
  <Box>
    <DiaryEntries entries={entries} surface="plain" />
  </Box>
));

export const EntriesLoading = story('entries skeleton', () => (
  <Box>
    <DiaryEntriesSkeleton surface="card" />
  </Box>
));
