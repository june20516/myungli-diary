import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ReaderGroupName } from '../../elements/reader-group';
import { SkeletonBone } from '../../elements/skeleton-bone';
import { StampedSeal } from '../../elements/stamped-seal';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';
import { PrimaryButton, primaryButtonHeights } from '../action/primary-button';
import { LiveAnnouncement } from '../feedback/live-announcement';
import { SkeletonCard, SkeletonTextLines } from '../feedback/skeleton';
import { SentenceBlock, SentenceSkeleton } from '../sentence/sentence-block';

import type { components } from '@/core/api/gen/schema';
import type { SlotId } from '@/core/ia/ia';
import type { Messages } from '@/core/l10n/messages';
import { useMessages } from '@/core/l10n/messages-context';

/**
 * 질문 카드의 상태(`guide-question-card` `states`): 그날 일기를 쓰기 전(`before`), 쓴 뒤(`after`), 상한까지 써서
 * 더 쓸 수 없음(`full`, D83).
 */
export const guideQuestionStates = ['before', 'after', 'full'] as const;
export type GuideQuestionState = (typeof guideQuestionStates)[number];

/** 질문 카드의 치수(`guide-question-card` `parts`). */
export const guideQuestionCard = {
  padding: space.s20,
  eyebrowGap: space.s8,
  actionGap: space.s16,
  eyebrowSkeletonWidth: 0.4,
} as const;

/** 가이드 질문과 일기 쓰기 버튼(`guide-question-card`). 일기를 쓰면 버튼 글자 뒤에 옅은 도장이 찍힙니다. */
export function GuideQuestionCard({
  state,
  eyebrow,
  question,
  actionLabel,
  onAction,
  questionSlotId,
  actionSlotId,
}: {
  state: GuideQuestionState;
  /** 질문 위의 머리글. 같은 말을 하는 섹션 제목이 있으면 주지 않습니다. */
  eyebrow?: string;
  question: components['schemas']['RenderedText'];
  actionLabel: string;
  /** 없거나 `full`이면 버튼이 꺼집니다. */
  onAction?: (() => void) | undefined;
  questionSlotId?: SlotId;
  actionSlotId?: SlotId;
}) {
  const { colors } = useTheme();
  const messages = useMessages();
  const { todayGuideLabel, todayGuideWritten } = messages;
  const announcement = announcementOf(messages, usePreviousState(state), state);
  const isWritten = state !== 'before';
  return (
    <View style={[styles.card, { backgroundColor: colors.bgSheet }]}>
      <ReaderGroupName label={todayGuideLabel} />
      {eyebrow !== undefined && (
        <AppText type="captionMd" color={colors.textSecondary} style={styles.eyebrow}>
          {eyebrow}
        </AppText>
      )}
      <SentenceBlock
        variant="card"
        text={question}
        showsTerms={false}
        {...(questionSlotId && { slotId: questionSlotId })}
        {...(isWritten && { color: colors.textSecondary })}
      />
      <View style={styles.action}>
        {isWritten && (
          <LiveAnnouncement
            role="status"
            label={announcement ?? todayGuideWritten}
            isLive={announcement !== undefined}
            style={StyleSheet.absoluteFill}
            testID="guide-question-status"
          />
        )}
        <StampedSeal
          isStamped={isWritten}
          size="card"
          variant="soft"
          style={styles.seal}
          testID="guide-question-seal"
        />
        <PrimaryButton
          label={actionLabel}
          onPress={state === 'full' ? undefined : onAction}
          variant={isWritten ? 'quiet' : 'filled'}
          testID={actionSlotId}
          {...(isWritten && { labelColor: colors.sealOnSoft })}
        />
      </View>
    </View>
  );
}

/** 바뀌기 전의 상태. 처음 상태 그대로면 undefined입니다. */
function usePreviousState(state: GuideQuestionState): GuideQuestionState | undefined {
  const [last, setLast] = useState<{ state: GuideQuestionState; previous?: GuideQuestionState }>({
    state,
  });
  if (last.state === state) return last.previous;
  setLast({ state, previous: last.state });
  return last.state;
}

/** 상태가 바뀐 카드가 한 번 알리는 말. 처음부터 쓴 상태였으면 알리지 않습니다. */
function announcementOf(
  { todayGuideWritten, todayGuideCtaFull, a11yListSeparator }: Messages,
  previous: GuideQuestionState | undefined,
  state: GuideQuestionState,
): string | undefined {
  if (previous === undefined || state === 'before') return undefined;
  const news = [];
  if (previous === 'before') news.push(todayGuideWritten);
  if (state === 'full') news.push(todayGuideCtaFull);
  return news.length > 0 ? news.join(a11yListSeparator) : undefined;
}

/** 불러오는 중: 머리글, 질문 두 줄, 버튼. */
export const GuideQuestionCardSkeleton = ({ index = 0 }: { index?: number }) => (
  <SkeletonCard padding={guideQuestionCard.padding}>
    <View style={styles.eyebrow}>
      <SkeletonTextLines
        type="captionMd"
        width={guideQuestionCard.eyebrowSkeletonWidth}
        index={index}
      />
    </View>
    <SentenceSkeleton variant="card" index={index + 1} />
    <View style={styles.action}>
      <SkeletonBone
        height={primaryButtonHeights.regular}
        borderRadius={radii.md}
        index={index + 3}
      />
    </View>
  </SkeletonCard>
);

const styles = StyleSheet.create({
  card: { padding: guideQuestionCard.padding, borderRadius: radii.lg },
  eyebrow: { marginBottom: guideQuestionCard.eyebrowGap },
  action: { marginTop: guideQuestionCard.actionGap },
  seal: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
