import { useState } from 'react';
import { View } from 'react-native';

import { Box, story } from '../../story';

import { line, luckyItems, reason } from './sample';

import { PrimaryButton } from '@/design/components/action/primary-button';
import {
  ShareImage,
  ShareImagePreview,
  type ShareImageVariant,
} from '@/design/components/today/share-image';

export default { title: '오늘/share-image' };

const content = {
  date: '10월 15일 목요일',
  dayKind: 'yongsin_day',
  dayKindLabel: '좋은 날',
  sentence: line(
    '오늘은 기운의 흐름이 나를 도와주는 날이에요. 먼저 연락해 보세요. 좋은 소식이 올 거예요.',
  ),
  reason,
  items: luckyItems,
  footer: '명리일기',
} as const;

const actualSize = (variant: ShareImageVariant) =>
  story(`${variant}/논리 크기 그대로(라이트 고정)`, () => (
    <ShareImage variant={variant} {...content} />
  ));

const nextVariant = { story: 'feed', feed: 'square', square: 'story' } as const;

/** 누를 때마다 비율이 바뀝니다. */
function Ratios() {
  const [variant, setVariant] = useState<ShareImageVariant>('story');
  return (
    <Box width={240}>
      <View style={{ gap: 16 }}>
        <ShareImagePreview variant={variant} {...content} />
        <PrimaryButton
          variant="quiet"
          label={`비율 바꾸기 (${variant})`}
          onPress={() => {
            setVariant(nextVariant[variant]);
          }}
        />
      </View>
    </Box>
  );
}

export const Story = actualSize('story');
export const Feed = actualSize('feed');
export const Square = actualSize('square');
export const Preview = story('ShareImagePreview/비율을 바꾸면 appear.seep', () => <Ratios />);
