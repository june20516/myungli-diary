import { StyleSheet, View } from 'react-native';

import type { components } from '@/core/api/gen/schema';
import { useMessages } from '@/core/l10n/messages-context';
import { Breathing } from '@/design/elements/breathing';
import { AppText } from '@/design/text/app-text';
import { useLineMetrics } from '@/design/text/line-metrics';
import { useTheme } from '@/design/theme/theme';
import { radii, space, type TypeTokens } from '@/design/tokens/gen/tokens';

type MergeSummary = components['schemas']['MergeSummary'];

/** 가져올 기록과 구매. 일기와 일정은 0이어도 보이고, 광고 제거는 남은 기간이 있을 때만 보입니다. */
export function MergeSummaryBox({ summary }: { summary: MergeSummary }) {
  const messages = useMessages();
  const { colors } = useTheme();
  const adFreeDays = summary.addedDays.adFree;
  return (
    <View testID="account-merge.summary" style={[styles.box, { backgroundColor: colors.bgSheet }]}>
      <AppText type="captionMd" color={colors.textSecondary}>
        {messages.accountMergeSummaryHead}
      </AppText>
      <Row
        name={messages.accountMergeSummaryDiary}
        value={messages.accountMergeSummaryDiaryCount({ count: summary.diaries })}
      />
      <Row
        name={messages.accountMergeSummaryEvent}
        value={messages.accountMergeSummaryEventCount({ count: summary.schedules })}
      />
      {adFreeDays > 0 && (
        <Row
          name={messages.accountMergeSummaryAdFree}
          value={messages.accountMergeSummaryAdFreeDays({ days: adFreeDays })}
        />
      )}
    </View>
  );
}

/** 스크린리더는 한 줄로 읽습니다. */
function Row({ name, value }: { name: string; value: string }) {
  const { colors } = useTheme();
  const { a11yListSeparator } = useMessages();
  return (
    <View accessible accessibilityLabel={[name, value].join(a11yListSeparator)} style={styles.row}>
      <AppText type="bodyUi" color={colors.textSecondary} style={styles.name}>
        {name}
      </AppText>
      <AppText type="bodyUi" style={styles.value}>
        {value}
      </AppText>
    </View>
  );
}

/** 요약을 받는 중. 같은 크기의 상자가 숨쉽니다. */
export function MergeSummarySkeleton() {
  const { skeletonLabel } = useMessages();
  const { colors } = useTheme();
  return (
    <View
      testID="account-merge.summary.loading"
      accessible
      role="progressbar"
      accessibilityLabel={skeletonLabel}
    >
      <Breathing style={[styles.box, { backgroundColor: colors.bgSheet }]}>
        <BoneLine type="captionMd" width="30%" />
        <BoneLine type="bodyUi" width="100%" />
        <BoneLine type="bodyUi" width="100%" />
      </Breathing>
    </View>
  );
}

/** 글 한 줄의 자리. 막대는 줄 높이의 60%입니다. */
function BoneLine({ type, width }: { type: keyof TypeTokens; width: `${number}%` }) {
  const { colors } = useTheme();
  const { exactHeight } = useLineMetrics({ type });
  return (
    <View style={[styles.boneLine, { height: exactHeight }]}>
      <View style={[styles.bone, { width, backgroundColor: colors.skeletonBone }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.s8, padding: space.s16, borderRadius: radii.md },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.s12 },
  name: { flex: 1 },
  value: { fontVariant: ['tabular-nums'] },
  boneLine: { justifyContent: 'center' },
  bone: { height: '60%', borderRadius: radii.xs },
});
