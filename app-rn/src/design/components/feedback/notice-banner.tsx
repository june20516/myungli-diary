import { StyleSheet, View } from 'react-native';

import { AppIcon } from '../../elements/app-icon';
import type { IconName } from '../../elements/icon-names';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { iconSizes, radii, space } from '../../tokens/gen/tokens';

import { LiveAnnouncement } from './live-announcement';
import { SeepPresence } from './seep-presence';

/** 변형의 아이콘(`notice-banner` `variants`). */
export const noticeIcons = {
  offline: 'wifiSlash',
  'time-unknown': 'clock',
  draft: 'notePencil',
  error: 'warningCircle',
  'notify-denied': 'bellSlash',
} as const satisfies Record<string, IconName>;

export type NoticeVariant = keyof typeof noticeIcons;

/**
 * 화면 내용 첫 줄의 안내(`notice-banner`). 떠 있지 않고 내용과 함께 스크롤됩니다. 닫기 버튼 없이 상태가 풀리면
 * 저절로 사라집니다.
 */
export function NoticeBanner({
  variant,
  message,
  present = true,
  inSheet = false,
  testID,
}: {
  variant: NoticeVariant;
  message: string;
  present?: boolean;
  /** 시트 안이면 바탕이 같아 보이지 않으므로 바탕을 `fill.soft`로 바꿉니다(V150). */
  inSheet?: boolean;
  testID?: string | undefined;
}) {
  const { colors } = useTheme();
  return (
    <SeepPresence present={present} style={styles.space}>
      <LiveAnnouncement
        label={message}
        role="status"
        testID={testID}
        style={[styles.banner, { backgroundColor: inSheet ? colors.fillSoft : colors.bgSheet }]}
      >
        <View style={styles.icon}>
          <AppIcon name={noticeIcons[variant]} size={iconSizes.s16} color={colors.textSecondary} />
        </View>
        <AppText type="captionLg" color={colors.textSecondary} style={styles.message}>
          {message}
        </AppText>
      </LiveAnnouncement>
    </SeepPresence>
  );
}

const styles = StyleSheet.create({
  space: { marginBottom: space.s16 },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.s8,
    padding: space.s12,
    borderRadius: radii.md,
  },
  // 첫 글줄의 가운데에 맞춥니다.
  icon: { marginTop: 1 },
  message: { flex: 1 },
});
