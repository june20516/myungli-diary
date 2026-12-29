import { Box, story } from '../../story';

import { PrimaryButton } from '@/design/components/action/primary-button';
import { ToastPill, useToast } from '@/design/components/feedback/toast';

export default { title: '피드백/toast' };

function Shower() {
  const showToast = useToast();
  return (
    <Box>
      <PrimaryButton
        label="토스트 보이기"
        onPress={() => {
          showToast('저장했어요');
        }}
      />
    </Box>
  );
}

export const Pressed = story('눌러서 보기 · 연속으로 누르면 하나만', () => <Shower />);

export const Pill = story('알약 모양', () => (
  <ToastPill message="저장했어요. 두 줄까지 보이고 그 뒤는 말줄임표예요." />
));
