import { View } from 'react-native';

import { story } from '../../story';

import { SkeletonBone } from '@/design/elements/skeleton-bone';

export default { title: '요소/skeleton.bone' };

export const Breathing = story('먹 숨쉬기', () => (
  <View style={{ gap: 8 }}>
    <SkeletonBone width={220} height={16} borderRadius={4} />
    <SkeletonBone width={160} height={16} borderRadius={4} index={1} />
    <SkeletonBone width={100} height={16} borderRadius={4} index={2} />
  </View>
));
