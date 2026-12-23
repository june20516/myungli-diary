import { Box, story } from '../../story';

import { PrimaryButton } from '@/design/components/action/primary-button';
import { type Dialogs, useDialogs } from '@/design/components/feedback/feedback-host';

export default { title: '피드백/dialog' };

function Opener({ label, open }: { label: string; open: (dialogs: Dialogs) => unknown }) {
  const dialogs = useDialogs();
  return (
    <Box>
      <PrimaryButton
        label={label}
        onPress={() => {
          open(dialogs);
        }}
      />
    </Box>
  );
}

export const Confirm = story('confirm', () => (
  <Opener
    label="confirm 열기"
    open={(dialogs) =>
      dialogs.ask({
        variant: 'confirm',
        title: '이대로 나갈까요?',
        body: '쓰던 내용은 초안으로 남아요.',
        confirm: '나가기',
        cancel: '계속 쓰기',
      })
    }
  />
));

export const Destructive = story('destructive · 처음 초점은 취소', () => (
  <Opener
    label="destructive 열기"
    open={(dialogs) =>
      dialogs.ask({
        variant: 'destructive',
        title: '일기를 지울까요?',
        body: '지우면 되돌릴 수 없어요.',
        confirm: '지우기',
        cancel: '취소',
      })
    }
  />
));

export const Notice = story('notice · 확인 하나, 바깥·뒤로도 확인', () => (
  <Opener
    label="notice 열기"
    open={(dialogs) =>
      dialogs.notify({
        body: '이미 사주를 저장한 계정이면 방금 입력한 정보 대신 저장된 정보를 써요.',
        confirm: '확인',
      })
    }
  />
));
