import { View } from 'react-native';

import { Box, noop, story } from '../../story';

import { SkeletonBlock, SkeletonTextLines } from '@/design/components/feedback/skeleton';
import { AppBar } from '@/design/components/frame/app-bar';
import { ProsePageBody } from '@/design/components/frame/page-layouts';
import { SentenceBlock } from '@/design/components/sentence/sentence-block';

export default { title: '화면 틀/prose-page-body (안내 글 본문)' };

const Paragraph = ({ children }: { children: string }) => (
  <SentenceBlock variant="body" text={{ segments: [{ text: children }] }} />
);

const ProsePage = ({ isLoading }: { isLoading: boolean }) => (
  <Box width="100%" height={520}>
    <AppBar title="계산 기준" onBack={noop} />
    <View style={{ flex: 1 }}>
      <ProsePageBody>
        <Paragraph>
          명리 해석은 한국에서 널리 쓰는 기준을 따라요. 여러 유파 가운데 하나로, 근거가 있는
          기준이에요.
        </Paragraph>
        <Paragraph>
          지장간은 하나만 고르지 않고 모두 보여 드려요. 유파마다 처리가 달라서 다른 앱과 결과가 다를
          수 있어요.
        </Paragraph>
        {isLoading ? (
          <SkeletonBlock>
            <SkeletonTextLines lines={3} type="sentenceBody" />
          </SkeletonBlock>
        ) : (
          <Paragraph>
            출생 시각은 동경 127.5° 기준으로 30분을 빼서 계산해요. 진태양시는 쓰지 않아요.
          </Paragraph>
        )}
        <Paragraph>음력은 한국천문연구원 기준의 한국 음력을 따라요.</Paragraph>
      </ProsePageBody>
    </View>
  </Box>
);

export const Paragraphs = story('문단', () => <ProsePage isLoading={false} />);
export const Loading = story('문단 자리 불러오는 중', () => <ProsePage isLoading />);
