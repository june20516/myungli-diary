import { Box, noop, story } from '../../story';

import { SkeletonBlock } from '@/design/components/feedback/skeleton';
import {
  type SajuPillar,
  SajuPillars,
  SajuPillarsSkeleton,
} from '@/design/components/saju/saju-pillars';
import { TermToken } from '@/design/components/sentence/term-token';

export default { title: '사주/saju-pillars' };

const pillar = (
  spoken: string,
  cells: Required<Pick<SajuPillar, 'stem' | 'branch'>>,
  [stemLabel, branchLabel]: readonly [string, string],
): SajuPillar => ({
  spoken,
  ...cells,
  stemLabel: <TermToken label={stemLabel} onPress={noop} />,
  branchLabel: <TermToken label={branchLabel} onPress={noop} />,
});

const hour = pillar(
  '시주',
  {
    stem: { element: 'water', hanja: '癸', reading: '계' },
    branch: { element: 'earth', hanja: '未', reading: '미' },
  },
  ['상관', '정인'],
);
const day = pillar(
  '일주',
  {
    stem: { element: 'metal', hanja: '庚', reading: '경' },
    branch: { element: 'earth', hanja: '辰', reading: '진' },
  },
  ['일간', '편인'],
);
const month = pillar(
  '월주',
  {
    stem: { element: 'metal', hanja: '辛', reading: '신' },
    branch: { element: 'fire', hanja: '巳', reading: '사' },
  },
  ['겁재', '편관'],
);
const year = pillar(
  '연주',
  {
    stem: { element: 'metal', hanja: '庚', reading: '경' },
    branch: { element: 'fire', hanja: '午', reading: '오' },
  },
  ['비견', '정관'],
);

export const Pillars = story('원국표', () => (
  <Box>
    <SajuPillars pillars={{ hour, day, month, year }} />
  </Box>
));
export const TimeUnknown = story('time-unknown', () => (
  <Box>
    <SajuPillars pillars={{ hour: { spoken: '시주' }, day, month, year }} />
  </Box>
));
export const Loading = story('loading', () => (
  <Box>
    <SkeletonBlock>
      <SajuPillarsSkeleton />
    </SkeletonBlock>
  </Box>
));
