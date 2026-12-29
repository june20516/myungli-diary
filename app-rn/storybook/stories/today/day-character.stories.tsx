import { Box, noop, story } from '../../story';

import { reason } from './sample';

import { DayCharacter } from '@/design/components/today/day-character';

export default { title: '오늘/day-character' };

const kinds = {
  gwiin: { kind: 'gwiin_day', label: '귀인의 날' },
  good: { kind: 'yongsin_day', label: '좋은 날' },
  gisin: { kind: 'gisin_day', label: '기신의 날' },
  ordinary: { kind: 'ordinary_day', label: '평범한 날' },
} as const;

const withReason = (name: keyof typeof kinds) =>
  story(`${name}/이유 + 근거 링크`, () => (
    <Box>
      <DayCharacter
        {...kinds[name]}
        reason={reason}
        evidence={{ subject: kinds[name].label, onPress: noop }}
      />
    </Box>
  ));
const badgeOnly = (name: keyof typeof kinds) =>
  story(`${name}/배지만`, () => <DayCharacter {...kinds[name]} />);

export const Gwiin = withReason('gwiin');
export const GwiinBadge = badgeOnly('gwiin');
export const Good = withReason('good');
export const GoodBadge = badgeOnly('good');
export const Gisin = withReason('gisin');
export const GisinBadge = badgeOnly('gisin');
export const Ordinary = withReason('ordinary');
export const OrdinaryBadge = badgeOnly('ordinary');
