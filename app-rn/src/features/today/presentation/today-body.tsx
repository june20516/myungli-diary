import { type ReactNode, useMemo, useRef } from 'react';
import { ScrollView, type ScrollViewInstance, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { TodayContent } from '../application/today-content';
import { dayStartOf } from '../model/day-start';

import { FeaturedTagButton, FortuneCard } from './fortune-card';
import { luckyExplainOf } from './lucky-explain';
import { solarTextOf } from './solar-text';
import { type FeaturedTag, todayDisplayOf } from './today-display';
import { TodayEventSection } from './today-event-section';
import type { TodayExits } from './today-exits';
import { TodayCardSection, TodaySection } from './today-section';

import { useClock, useIsBefore } from '@/core/clock/clock-context';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { DiaryEntries } from '@/design/components/diary/diary-entries';
import { NoticeBanner } from '@/design/components/feedback/notice-banner';
import { SeepOnChange } from '@/design/components/feedback/seep-presence';
import { ReactionButton } from '@/design/components/sentence/reaction-button';
import { DateHeader } from '@/design/components/today/date-header';
import { GuideQuestionCard } from '@/design/components/today/guide-question-card';
import { LUCKY_ROW_INSET, LuckyCardRow } from '@/design/components/today/lucky-card';
import { useStickToEnd } from '@/design/interaction/use-stick-to-end';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';
import { diaryWriteEntryOf } from '@/features/diary/model/diary-list';
import type { TodayScheduleSummary } from '@/features/schedule/model/day-schedules';

/** 일기를 쓰는 입구에 따른 질문 카드의 상태와 버튼 문구. */
const guideCards = {
  first: { state: 'before', action: 'todayGuideCta' },
  more: { state: 'after', action: 'todayGuideCtaWritten' },
  full: { state: 'full', action: 'todayGuideCtaFull' },
} as const;

/** 오늘 화면의 내용. 날짜 머리, 총운, 사주 기운, 행운, 일정, 오늘의 질문 순서입니다(D108). */
export function TodayBody({
  content,
  notice,
  schedule,
  isLiked,
  onToggleLike,
  exits,
}: {
  content: TodayContent;
  /** 스크롤의 첫 줄에 놓는 오프라인 배너. */
  notice: ReactNode;
  schedule: TodayScheduleSummary | null;
  /** 총운 첫 문장의 좋아요. */
  isLiked: boolean;
  onToggleLike: () => void;
  exits: TodayExits;
}) {
  const { date, names, diaries } = content;
  const daily = content.view.response;
  const messages = useMessages();
  const language = useLanguage();
  const { colors } = useTheme();
  const { timezone } = useClock();
  const { bottom } = useSafeAreaInsets();
  const isBeforeDayStart = useIsBefore(dayStartOf(daily));
  const display = useMemo(
    () => todayDisplayOf({ daily, names, messages, language, timezone, isBeforeDayStart }),
    [daily, names, messages, language, timezone, isBeforeDayStart],
  );
  const scroll = useRef<ScrollViewInstance>(null);
  const stick = useStickToEnd(scroll);
  const guide = guideCards[diaryWriteEntryOf(diaries.length)];
  const openTag = (tag: FeaturedTag) => exits.tag({ tag, daily, names });

  return (
    <SeepOnChange changeKey={JSON.stringify(display)} testID="today.content" style={styles.fill}>
      <ScrollView
        ref={scroll}
        {...stick}
        showsVerticalScrollIndicator={false}
        testID="today.scroll"
        contentContainerStyle={[styles.content, { paddingBottom: bottom + space.s32 }]}
      >
        {notice}
        <View testID="today.date.solar">
          <DateHeader
            solar={solarTextOf(date, messages, language)}
            lunar={display.lunar ?? undefined}
            iljin={display.iljin}
            virtues={display.virtues.map(({ glyph, label, explain, evidenceSlotId }) => ({
              ...{ glyph, label },
              onPress: () =>
                exits.explain({
                  ...{ kind: 'sentence', title: label, body: explain },
                  origin: { slotId: evidenceSlotId, subject: { kind: 'daily', opened: daily } },
                }),
            }))}
          />
        </View>
        {display.isTimeUnknown && (
          <View style={styles.timeUnknown}>
            <NoticeBanner
              variant="time-unknown"
              message={messages.sajuChartTimeUnknownNotice}
              testID="today.time-unknown"
            />
          </View>
        )}

        <TodayCardSection
          title={messages.todayFortuneTitle}
          titleSlotId="today.fortune.title"
          trailing={
            display.head?.isReactable && (
              <ReactionButton
                isOn={isLiked}
                label={isLiked ? messages.todayReactionLabelSelected : messages.todayReactionLabel}
                onChange={onToggleLike}
              />
            )
          }
        >
          <FortuneCard
            {...{ display, daily }}
            onExplain={exits.explain}
            onEvidence={exits.evidence}
            onFeatured={openTag}
          />
        </TodayCardSection>

        {(display.hasNoFeatured || display.featured.length > 0) && (
          <TodayCardSection title={messages.todayFeaturedTitle} titleSlotId="today.featured.title">
            {display.hasNoFeatured ? (
              <AppText testID="today.featured.empty" type="bodyUi" color={colors.textSecondary}>
                {messages.todayFeaturedEmpty}
              </AppText>
            ) : (
              <View testID="today.featured" style={styles.tags}>
                {display.featured.map((tag) => (
                  <FeaturedTagButton key={tag.key} tag={tag} onPress={openTag} />
                ))}
              </View>
            )}
          </TodayCardSection>
        )}

        <TodayCardSection
          title={messages.todayLuckyTitle}
          titleSlotId="today.lucky.title"
          cardStyle={styles.luckyCard}
        >
          <LuckyCardRow
            items={display.lucky}
            onOpen={(item) =>
              exits.explain(luckyExplainOf(item, { daily, names, isBeforeDayStart, messages }))
            }
          />
        </TodayCardSection>

        <TodayEventSection summary={schedule} onPress={() => void exits.daySheet(date)} />

        <TodaySection title={messages.todayGuideTitle} titleSlotId="today.guide.title">
          <GuideQuestionCard
            state={guide.state}
            question={display.guide}
            actionLabel={messages[guide.action]}
            onAction={() => {
              exits.writeDiary(date);
            }}
            questionSlotId="today.guide.question"
            actionSlotId="today.guide.cta"
          />
          <DiaryEntries
            surface="card"
            entries={diaries.map(({ id, createdAt, excerpt }) => ({
              ...{ id, createdAt, excerpt },
              onPress: () => {
                exits.viewDiary(id);
              },
            }))}
          />
        </TodaySection>
      </ScrollView>
    </SeepOnChange>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: space.s20, paddingTop: space.s8 },
  // 배너가 아래에 스스로 두는 여백만큼 다음 섹션과의 사이를 줄입니다.
  timeUnknown: { marginTop: space.s16, marginBottom: -space.s16 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s8 },
  luckyCard: { paddingVertical: space.s16 - LUCKY_ROW_INSET },
});
