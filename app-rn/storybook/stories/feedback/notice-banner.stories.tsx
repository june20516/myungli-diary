import { View } from 'react-native';

import { Box, story } from '../../story';

import { NoticeBanner, type NoticeVariant } from '@/design/components/feedback/notice-banner';
import { useTheme } from '@/design/theme/theme';

export default { title: '피드백/notice-banner' };

const NOTIFY_DENIED =
  '기기 설정에서 이 앱의 알림이 꺼져 있어요. 아침 알림을 받으려면 설정에서 허용해 주세요.';

const banner = (name: string, variant: NoticeVariant, message: string) =>
  story(name, () => (
    <Box>
      <NoticeBanner variant={variant} message={message} />
    </Box>
  ));

function InSheet() {
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.bgSheet, padding: 24 }}>
      <Box width={312}>
        <NoticeBanner variant="notify-denied" message={NOTIFY_DENIED} inSheet />
      </Box>
    </View>
  );
}

export const Offline = banner(
  'offline',
  'offline',
  '인터넷에 연결되어 있지 않아 받아둔 내용을 보여 드려요.',
);
export const TimeUnknown = banner(
  'timeUnknown',
  'time-unknown',
  '태어난 시간을 몰라 시주 없이 풀이했어요.',
);
export const Draft = banner('draft', 'draft', '이어 쓸 일기가 있어요.');
export const Failure = banner(
  'error',
  'error',
  '잠시 문제가 생겼어요. 조금 뒤에 다시 시도해 주세요.',
);
export const NotifyDenied = banner('notifyDenied', 'notify-denied', NOTIFY_DENIED);
export const NotifyDeniedInSheet = story('시트 안(notify-denied)', () => <InSheet />);
