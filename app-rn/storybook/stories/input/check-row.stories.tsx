import { useState } from 'react';

import { Box, noop, story } from '../../story';

import { CheckCard, InlineCheck } from '@/design/components/input/check-row';

export default { title: '입력/check-row' };

function Card({ initial = false, isDisabled = false }) {
  const [isChecked, setIsChecked] = useState(initial);
  return (
    <Box>
      <CheckCard
        label="이용약관에 동의합니다 (필수)"
        isChecked={isChecked}
        onChange={isDisabled ? undefined : setIsChecked}
        view={{ label: '보기', onPress: noop }}
      />
    </Box>
  );
}

function Inline() {
  const [isChecked, setIsChecked] = useState(false);
  return (
    <Box>
      <InlineCheck label="태어난 시간을 몰라요" isChecked={isChecked} onChange={setIsChecked} />
    </Box>
  );
}

export const Unchecked = story('card', () => <Card />);
export const Checked = story('card(checked)', () => <Card initial />);
export const Disabled = story('card(disabled)', () => <Card isDisabled />);
export const InlineRow = story('inline', () => <Inline />);
