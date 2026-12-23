import { Box, noop, story } from '../../story';

import { PrimaryButton } from '@/design/components/action/primary-button';
import { EmptyState } from '@/design/components/feedback/empty-state';

export default { title: '피드백/empty-state' };

export const WithAction = story('문장 + 주 버튼', () => (
  <Box height={360}>
    <EmptyState
      body="아직 쓴 일기가 없어요. 오늘의 한 줄부터 남겨 볼까요?"
      action={<PrimaryButton label="일기 쓰기" onPress={noop} />}
    />
  </Box>
));

export const SentenceOnly = story('문장만', () => (
  <Box height={360}>
    <EmptyState body="이 태그의 일기가 아직 없어요." />
  </Box>
));
