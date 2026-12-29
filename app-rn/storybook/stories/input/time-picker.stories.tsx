import { useState } from 'react';

import { Box, story } from '../../story';

import { BirthTimePicker, TimePicker } from '@/design/components/input/time-picker';

export default { title: '입력/time-picker' };

const HALF_PAST_SEVEN = { hour: 7, minute: 30 };

function Birth({
  hourName,
  startsUnknown = false,
}: {
  hourName?: string;
  startsUnknown?: boolean;
}) {
  const [value, setValue] = useState(HALF_PAST_SEVEN);
  const [isUnknown, setIsUnknown] = useState(startsUnknown);
  return (
    <Box>
      <BirthTimePicker
        value={value}
        onChange={setValue}
        isUnknown={isUnknown}
        onChangeUnknown={setIsUnknown}
        unknownNotice="시간을 몰라도 풀이할 수 있어요."
        hourName={hourName}
      />
    </Box>
  );
}

function Notify() {
  const [value, setValue] = useState(HALF_PAST_SEVEN);
  return (
    <Box>
      <TimePicker value={value} onChange={setValue} />
    </Box>
  );
}

export const WithHourName = story('birth(시진 확인 줄)', () => (
  <Birth hourName="사시 (09:30~11:30)" />
));
export const WithoutHourName = story('birth(확인 줄 없음)', () => <Birth />);
export const Unknown = story('birth(모름)', () => <Birth startsUnknown />);
export const NotifyTime = story('notify(5분 단위)', () => <Notify />);
