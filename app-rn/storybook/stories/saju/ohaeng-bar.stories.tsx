import { Box, story } from '../../story';

import { OhaengBar, type OhaengShare } from '@/design/components/saju/ohaeng-bar';

export default { title: '사주/ohaeng-bar' };

const share = (name: string, value: number): OhaengShare => ({
  name,
  value,
  count: value.toFixed(1),
});

const Bar = ({ wood = 0, fire = 0, earth = 0, metal = 0, water = 0 }) => (
  <Box>
    <OhaengBar
      spoken="오행 분포"
      shares={{
        wood: share('목', wood),
        fire: share('화', fire),
        earth: share('토', earth),
        metal: share('금', metal),
        water: share('수', water),
      }}
    />
  </Box>
);

export const Shares = story('분포', () => (
  <Bar wood={0.6} fire={3.3} earth={2.55} metal={2.9} water={1.15} />
));
export const Zero = story('zero', () => <Bar fire={4} metal={2} />);
