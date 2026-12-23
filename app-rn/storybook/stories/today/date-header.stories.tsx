import { Box, noop, story } from '../../story';

import { DateHeader, DateHeaderSkeleton } from '@/design/components/today/date-header';

export default { title: '오늘/date-header/DateHeader' };

const SOLAR = '10월 13일 화요일';
const LUNAR = '음력 8월 24일';
const iljin = { shown: '癸未(계미)일', spoken: '계미일' };

export const Today = story('today: 날짜, 음력, 일진', () => (
  <Box>
    <DateHeader solar={SOLAR} lunar={LUNAR} iljin={iljin} />
  </Box>
));
export const TwoVirtues = story('today: 덕일 둘(천덕일, 월덕일)', () => (
  <Box>
    <DateHeader
      solar="10월 19일 월요일"
      lunar="음력 8월 30일"
      iljin={{ shown: '丙寅(병인)일', spoken: '병인일' }}
      virtues={[
        { glyph: '德', label: '천덕일', onPress: noop },
        { glyph: '德', label: '월덕일', onPress: noop },
      ]}
    />
  </Box>
));
export const DaySheet = story('day-sheet: 날짜와 음력', () => (
  <Box>
    <DateHeader solar={SOLAR} lunar={LUNAR} />
  </Box>
));
export const WithoutLunar = story('음력 없음', () => (
  <Box>
    <DateHeader solar={SOLAR} iljin={iljin} />
  </Box>
));
export const Loading = story('loading', () => (
  <Box>
    <DateHeaderSkeleton solar={SOLAR} />
  </Box>
));
