import { View } from 'react-native';

import { story } from '../../story';

import { AppIcon, FilledIcon } from '@/design/elements/app-icon';

export default { title: '요소/icon' };

export const Weights = story('Light · Regular · 경고', () => (
  <View style={{ flexDirection: 'row', gap: 16 }}>
    <AppIcon name="heart" />
    <AppIcon name="heart" weight="regular" />
    <FilledIcon name="warningCircle" size={24} />
  </View>
));
