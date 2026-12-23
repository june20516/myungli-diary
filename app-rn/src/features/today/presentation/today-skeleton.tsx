import { StyleSheet, View } from 'react-native';

import { solarTextOf } from './solar-text';
import { TodaySection } from './today-section';

import type { CalendarDate } from '@/core/clock/calendar-date';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { SkeletonCard } from '@/design/components/feedback/skeleton';
import { HanjaTagSkeleton } from '@/design/components/sentence/hanja-tag';
import { SentenceSkeleton } from '@/design/components/sentence/sentence-block';
import { DateHeaderSkeleton } from '@/design/components/today/date-header';
import { GuideQuestionCardSkeleton } from '@/design/components/today/guide-question-card';
import { LUCKY_ROW_INSET, LuckyCardSkeleton } from '@/design/components/today/lucky-card';
import { space } from '@/design/tokens/gen/tokens';

/** 불러오는 중. 날짜와 섹션 제목은 그대로 보이고, 있을 때도 없을 때도 있는 일정은 자리를 두지 않습니다(V66). */
export function TodaySkeleton({ date }: { date: CalendarDate }) {
  const messages = useMessages();
  const language = useLanguage();
  return (
    <View style={styles.body}>
      <DateHeaderSkeleton solar={solarTextOf(date, messages, language)} />
      <TodaySection title={messages.todayFortuneTitle}>
        <SkeletonCard padding={space.s16}>
          <View style={styles.tags}>
            <HanjaTagSkeleton index={1} />
            <HanjaTagSkeleton index={2} />
          </View>
          <SentenceSkeleton variant="card" index={3} />
        </SkeletonCard>
      </TodaySection>
      <TodaySection title={messages.todayFeaturedTitle}>
        <SkeletonCard padding={space.s16}>
          <HanjaTagSkeleton index={5} />
        </SkeletonCard>
      </TodaySection>
      <TodaySection title={messages.todayLuckyTitle}>
        <SkeletonCard padding={space.s16} paddingVertical={space.s16 - LUCKY_ROW_INSET}>
          <LuckyCardSkeleton index={6} />
        </SkeletonCard>
      </TodaySection>
      <TodaySection title={messages.todayGuideTitle}>
        <GuideQuestionCardSkeleton index={9} />
      </TodaySection>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: space.s20, paddingTop: space.s8 },
  tags: { flexDirection: 'row', gap: space.s8, marginBottom: space.s12 },
});
