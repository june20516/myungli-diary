import { Box, noop, story } from '../../story';

import { DaeunTable } from '@/design/components/saju/daeun-table';
import type { LuckGanji } from '@/design/components/saju/luck-pillar';

export default { title: '사주/daeun-table' };

type Element = LuckGanji['stem']['element'];
type Ganji = readonly [Element, string, Element, string];

const daeun: readonly (readonly [number, ...Ganji])[] = [
  [4, 'metal', '庚', 'earth', '辰'],
  [14, 'earth', '己', 'wood', '卯'],
  [24, 'earth', '戊', 'wood', '寅'],
  [34, 'fire', '丁', 'earth', '丑'],
  [44, 'fire', '丙', 'water', '子'],
  [54, 'wood', '乙', 'water', '亥'],
];
const seun: readonly (readonly [number, ...Ganji])[] = [
  [2023, 'water', '癸', 'wood', '卯'],
  [2024, 'wood', '甲', 'earth', '辰'],
  [2025, 'wood', '乙', 'fire', '巳'],
  [2026, 'fire', '丙', 'fire', '午'],
  [2027, 'fire', '丁', 'earth', '未'],
  [2028, 'earth', '戊', 'metal', '申'],
  [2029, 'earth', '己', 'metal', '酉'],
  [2030, 'metal', '庚', 'earth', '戌'],
  [2031, 'metal', '辛', 'water', '亥'],
  [2032, 'water', '壬', 'water', '子'],
];

const label = (text: string) => ({ text, onPress: noop });
const pillarOf = ([stem, stemHanja, branch, branchHanja]: Ganji): LuckGanji => ({
  stem: { element: stem, hanja: stemHanja },
  branch: { element: branch, hanja: branchHanja },
});
const spokenGanji = ([, stem, , branch]: Ganji) => `${stem} ${branch}`;

const BIRTH_YEAR = 1989;

export const DaeunAndSeun = story('대운·세운', () => (
  <Box>
    <DaeunTable
      daeun={daeun.map(([age, ...ganji]) => ({
        age,
        startYear: BIRTH_YEAR + age,
        pillar: pillarOf(ganji),
        labels: {
          tenGod: label('비견'),
          branchTenGod: label('편인'),
          twelveStage: label('장생'),
        },
        spoken: {
          age: `대운 ${String(age)}세부터`,
          ganji: spokenGanji(ganji),
          startYear: `${String(BIRTH_YEAR + age)}년`,
        },
      }))}
      seun={seun.map(([year, ...ganji]) => ({
        year,
        pillar: pillarOf(ganji),
        tenGod: label('상관'),
        spoken: { year: `${String(year)}년`, ganji: spokenGanji(ganji) },
      }))}
      currentIndex={3}
      thisYear={2026}
    />
  </Box>
));
