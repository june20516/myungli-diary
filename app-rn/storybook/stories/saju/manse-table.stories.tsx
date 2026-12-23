import { Box, noop, story } from '../../story';

import type { BandValues, HiddenStem } from '@/design/components/saju/band-table';
import { ManseTable } from '@/design/components/saju/manse-table';

export default { title: '사주/manse-table' };

const label = (text: string) => ({ text, onPress: noop });
const stem = (
  element: HiddenStem['element'],
  hanja: string,
  reading: string,
  tenGod: string,
): HiddenStem => ({ element, hanja, spoken: `${hanja} ${reading}`, tenGod: label(tenGod) });

const hour: BandValues = {
  hiddenStems: [
    stem('fire', '丁', '정', '정관'),
    stem('wood', '乙', '을', '정재'),
    stem('earth', '己', '기', '정인'),
  ],
  twelveStage: label('관대'),
  shinsal: [label('천을귀인')],
};
const rest: Record<'day' | 'month' | 'year', BandValues> = {
  day: {
    hiddenStems: [
      stem('wood', '乙', '을', '정재'),
      stem('water', '癸', '계', '상관'),
      stem('earth', '戊', '무', '편인'),
    ],
    twelveStage: label('양'),
    shinsal: [label('화개')],
  },
  month: {
    hiddenStems: [
      stem('fire', '丙', '병', '편관'),
      stem('metal', '庚', '경', '비견'),
      stem('earth', '戊', '무', '편인'),
    ],
    twelveStage: label('장생'),
    shinsal: [],
  },
  year: {
    hiddenStems: [stem('fire', '丁', '정', '정관'), stem('earth', '己', '기', '정인')],
    // 사전에 이름이 없으면(A65) 누를 수 없는 글자입니다.
    twelveStage: { text: '목욕' },
    shinsal: [],
  },
};

const Manse = ({ hour }: { hour: BandValues | null }) => (
  <Box>
    <ManseTable
      basis="내 일간 庚(경금) 기준"
      basisGlyph="庚"
      columns={{ ...rest, hour }}
      onBandPress={noop}
    />
  </Box>
);

export const Full = story('만세력', () => <Manse hour={hour} />);
export const TimeUnknown = story('time-unknown', () => <Manse hour={null} />);
