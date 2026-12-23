import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppIcon } from '../../elements/app-icon';
import type { IconName } from '../../elements/icon-names';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { iconSizes, space } from '../../tokens/gen/tokens';

import { LiveAnnouncement } from './live-announcement';

/** 아이콘을 담는 원의 지름. */
export const STATE_CIRCLE_SIZE = 56;

/** `empty-state`와 `error-state`의 배치: 원 안 아이콘과 문장, 그 아래 자식. 내용의 가운데가 높이의 40%에 옵니다. */
export function StateLayout({
  icon,
  sentence,
  isAlert = false,
  isInline = false,
  testID,
  children,
}: {
  icon: IconName;
  sentence: string;
  /** 오류면 나타날 때 스크린리더가 바로 읽습니다. */
  isAlert?: boolean;
  /** 스크롤되는 내용 사이에 놓이는지. 자리를 차지하지 않고 내용 높이만큼만 둡니다. */
  isInline?: boolean | undefined;
  testID?: string | undefined;
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  const visual = (
    <>
      <View style={[styles.circle, { backgroundColor: colors.statusBg }]}>
        <AppIcon name={icon} size={iconSizes.s28} color={colors.actionPrimary} />
      </View>
      <AppText type="sentenceBody" color={colors.textSecondary} style={styles.sentence}>
        {sentence}
      </AppText>
    </>
  );
  const content = (
    <>
      {isAlert ? (
        <LiveAnnouncement label={sentence} role="alert" style={styles.visual}>
          {visual}
        </LiveAnnouncement>
      ) : (
        <View accessible accessibilityLabel={sentence} style={styles.visual}>
          {visual}
        </View>
      )}
      {children}
    </>
  );
  if (isInline) {
    return (
      <View testID={testID} style={styles.content}>
        {content}
      </View>
    );
  }
  return (
    <View testID={testID} style={styles.screen}>
      <View style={styles.area}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.scroll}
          contentContainerStyle={styles.content}
        >
          {content}
        </ScrollView>
      </View>
      <View style={styles.below} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, flexShrink: 1 },
  // 아래 20%를 뺀 자리의 가운데가 전체의 40%입니다. 내용이 길면 아래 자리가 먼저 줄고, 그다음 스크롤됩니다.
  area: { flexGrow: 1, flexShrink: 1, justifyContent: 'center' },
  below: { height: '20%', flexShrink: 1000 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { paddingHorizontal: space.s20 },
  visual: { alignItems: 'center', gap: space.s16 },
  circle: {
    width: STATE_CIRCLE_SIZE,
    height: STATE_CIRCLE_SIZE,
    borderRadius: STATE_CIRCLE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sentence: { textAlign: 'center' },
});
