import { StyleSheet, View } from 'react-native';

import { useMessages } from '@/core/l10n/messages-context';
import { DiarySummarySkeleton } from '@/design/components/diary/diary-summary';
import { SkeletonTextLines } from '@/design/components/feedback/skeleton';
import { Section } from '@/design/components/frame/section';
import { sectionHeader } from '@/design/components/frame/section-header';
import { LuckPillarSkeleton } from '@/design/components/saju/luck-pillar';
import { SajuPillarsSkeleton } from '@/design/components/saju/saju-pillars';
import { SentenceSkeleton } from '@/design/components/sentence/sentence-block';
import { LuckyCardSkeleton } from '@/design/components/today/lucky-card';
import { space } from '@/design/tokens/gen/tokens';

/** 용신의 이름 줄이 차지하는 폭. */
const YONGSIN_NAME_WIDTH = 0.4;

/** 불러오는 중. 섹션 제목은 그대로 보입니다(V66). */
export function MySajuSkeleton() {
  const messages = useMessages();
  return (
    <View style={styles.sections}>
      <Section title={messages.mySajuChartTitle}>
        <SajuPillarsSkeleton />
      </Section>
      <Section title={messages.mySajuIlganTitle}>
        <View style={styles.lines}>
          <SentenceSkeleton variant="card" index={1} />
          <SentenceSkeleton variant="body" index={3} />
        </View>
      </Section>
      <Section title={messages.mySajuYongsinTitle}>
        <View style={styles.lines}>
          <SkeletonTextLines type="bodyUi" width={YONGSIN_NAME_WIDTH} index={5} />
          <LuckyCardSkeleton count={1} index={6} />
          <SentenceSkeleton variant="body" index={7} />
        </View>
      </Section>
      <Section title={messages.mySajuFlowTitle}>
        <View style={styles.pillars}>
          <LuckPillarSkeleton index={8} />
          <LuckPillarSkeleton index={11} />
        </View>
      </Section>
      <Section title={messages.mySajuRecordTitle}>
        <DiarySummarySkeleton />
      </Section>
    </View>
  );
}

const styles = StyleSheet.create({
  sections: {
    gap: sectionHeader.sectionGap,
    paddingHorizontal: space.s20,
    paddingTop: space.s8,
  },
  lines: { gap: sectionHeader.contentGap },
  pillars: { gap: space.s16 },
});
