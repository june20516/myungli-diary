import { View } from 'react-native';

import { Box, story } from '../../story';

import { SkeletonBlock, SkeletonTextLines } from '@/design/components/feedback/skeleton';
import { SkeletonBone } from '@/design/elements/skeleton-bone';

export default { title: '피드백/skeleton' };

export const TextLines = story('글줄', () => (
  <Box>
    <SkeletonBlock delay={0}>
      <SkeletonTextLines lines={3} />
    </SkeletonBlock>
  </Box>
));

export const Layout = story('직접 짠 배치', () => (
  <Box>
    <SkeletonBlock delay={0}>
      {/* 원본도 폭을 주지 않은 뼈가 보이지 않습니다. */}
      <View style={{ gap: 8, alignItems: 'flex-start' }}>
        <SkeletonBone height={120} borderRadius={20} />
        <SkeletonBone height={16} width={200} borderRadius={4} index={1} />
      </View>
    </SkeletonBlock>
  </Box>
));
