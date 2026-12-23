import { View } from 'react-native';

import { story } from '../../story';

import { StatusTag } from '@/design/elements/tags';

export default { title: '요소/tag.status' };

export const Labels = story('진행 중·다음·지금·올해', () => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
    {['진행 중', '다음', '지금', '올해'].map((label) => (
      <StatusTag key={label} label={label} />
    ))}
  </View>
));
