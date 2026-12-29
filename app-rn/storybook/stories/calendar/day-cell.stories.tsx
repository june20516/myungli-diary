import { View } from 'react-native';

import { Box, noop, story } from '../../story';

import { calendarDate } from '@/core/clock/calendar-date';
import {
  DayCell,
  type DayCellData,
  type DayCellProps,
} from '@/design/components/calendar/day-cell';
import { AppText } from '@/design/text/app-text';

export default { title: '달력/day-cell' };

const day: DayCellData = {
  date: calendarDate(2026, 10, 11),
  label: '10월 11일',
  luck: 'good',
  lunar: '1',
};
const written = {
  ...day,
  label: '10월 11일, 일기 있음, 일정 1개',
  hasDiary: true,
  hasEvent: true,
};

const cells: readonly (readonly [string, DayCellProps])[] = [
  ['평소', { data: day, onPress: noop }],
  ['오늘', { data: day, onPress: noop, isToday: true }],
  ['선택', { data: day, onPress: noop, isSelected: true }],
  ['선택+일기', { data: written, onPress: noop, isSelected: true }],
  ['바깥 달', { data: day, onPress: noop, isOutsideMonth: true }],
  ['누를 수 없음', { data: day }],
];

export const States = story('상태', () => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
    {cells.map(([name, cell]) => (
      <Box key={name} width={64}>
        <DayCell {...cell} />
        <AppText type="captionSm">{name}</AppText>
      </Box>
    ))}
  </View>
));
