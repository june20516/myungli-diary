import type { StyleProp, ViewStyle } from 'react-native';

import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';

import { LiveAnnouncement } from './live-announcement';

/** 버튼 옆에 남아 있는 실패 안내. 토스트와 달리 다시 시도할 때까지 보입니다. */
export function FailureNotice({
  text,
  style,
  testID,
}: {
  text: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const { colors } = useTheme();
  return (
    <LiveAnnouncement testID={testID} label={text} role="alert" style={style}>
      <AppText type="bodyUi" color={colors.textPrimary}>
        {text}
      </AppText>
    </LiveAnnouncement>
  );
}
