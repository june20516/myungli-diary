import { Box, story } from '../../story';

import { LockVeil, lockVeilLines } from '@/design/elements/lock-veil';

export default { title: '요소/lock.veil' };

export const WithoutLead = story('앞부분 없음(원전 두 줄)', () => (
  <Box width={300}>
    <LockVeil title="원전" stateLabel="잠김" lines={lockVeilLines.source} />
  </Box>
));

export const WithLead = story('앞부분 있음(판정 근거 세 줄)', () => (
  <Box width={300}>
    <LockVeil
      title="판정 근거"
      stateLabel="잠김"
      lines={lockVeilLines.basis}
      lead={{ segments: [{ text: '오늘은 용신의' }] }}
    />
  </Box>
));
