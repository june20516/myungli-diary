import { story } from '../../story';

import { calendarDate } from '@/core/clock/calendar-date';
import { DateBlock } from '@/design/components/diary/date-block';

export default { title: '일기/date-block' };

const date = calendarDate(2026, 11, 5);

export const WithIljin = story('일진 있음', () => (
  <DateBlock date={date} iljin={{ shown: '癸未(계미)일', spoken: '계미일' }} />
));
export const IljinLoading = story('일진 불러오는 중', () => (
  <DateBlock date={date} iljin="loading" />
));
