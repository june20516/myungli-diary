import { useState } from 'react';

import { Box, story } from '../../story';

import { useMessages } from '@/core/l10n/messages-context';
import { AccountChoice, type AccountKind } from '@/design/components/input/account-choice';

export default { title: '입력/account-choice' };

function Accounts() {
  const messages = useMessages();
  const [selected, setSelected] = useState<AccountKind | null>(null);
  const saju = { calendar: '양력', date: '1990.04.15', time: '오전 7:30' };
  return (
    <Box width={320}>
      <AccountChoice
        label={messages.accountMergeChoiceLabel}
        options={{
          current: { name: '달', saju: messages.accountChoiceSaju(saju) },
          other: { name: '별', saju: messages.accountChoiceSajuEmpty },
        }}
        selected={selected}
        onSelect={setSelected}
      />
    </Box>
  );
}

export const Choosing = story('고르기(none → selected)', () => <Accounts />);
