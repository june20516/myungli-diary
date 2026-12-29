import { type ReactNode, type Ref, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { Seal, sealContentColors, sealSizes } from '../../elements/seal';
import { ShrinkToFit } from '../../elements/shrink-to-fit';
import { sealStampFrame } from '../../interaction/frames';
import type { ViewHandle } from '../../interaction/ink-pressable';
import { linearTiming } from '../../interaction/linear-timing';
import { useMotionPrefs } from '../../interaction/motion-prefs';
import { PatternView } from '../../interaction/pattern-view';
import { motionModeOf, patterns } from '../../interaction/patterns';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';
import { SkeletonCard, SkeletonTextLines } from '../feedback/skeleton';
import { HanjaTag, type HanjaTagProps } from '../sentence/hanja-tag';

import { type CalendarDate, partsOfDate } from '@/core/clock/calendar-date';

/** 일기 종이의 치수(`diary-editor` `parts`). */
export const diaryPaper = {
  padding: space.s16,
  sealGap: space.s12,
  seal: 'paper',
  question: { size: 14, marginBottom: space.s16, paddingStart: space.s12 },
  quoteLine: { width: 3, radius: radii.full },
  tags: { gap: space.s8, marginTop: space.s16 },
  skeleton: { questionLines: 2, bodyLines: 5 },
} as const;

/** 일기 종이(`surface.paper`). 글이 길어도 도장이 글을 덮지 않게 아래 끝에 도장 자리를 늘 비워 둡니다. */
export function DiaryPaper({
  seal,
  sealRef,
  children,
}: {
  seal: ReactNode;
  sealRef?: Ref<ViewHandle>;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View testID="diary-paper" style={[styles.paper, { backgroundColor: colors.bgSheet }]}>
      {children}
      <View ref={sealRef} testID="diary-seal-room" collapsable={false} style={styles.seal}>
        {seal}
      </View>
    </View>
  );
}

/** 종이에 찍힌 날짜 도장. `isStamping`이면 나타날 때 찍히는 움직임이 있습니다. */
export function DateSeal({
  date,
  isStamping = false,
}: {
  date: CalendarDate;
  isStamping?: boolean;
}) {
  const { colors } = useTheme();
  const mode = motionModeOf(patterns.sealStamp, useMotionPrefs());
  const progress = useSharedValue(isStamping ? 0 : 1);
  useEffect(() => {
    if (isStamping) progress.value = withTiming(1, linearTiming(patterns.sealStamp.duration));
  }, [isStamping, progress]);
  const frame = useDerivedValue(() => sealStampFrame(progress.value, mode));
  const { month, day } = partsOfDate(date);
  return (
    <View {...hiddenFromReader}>
      <PatternView frame={frame} blurs={isStamping && mode === 'full'}>
        <Seal size={diaryPaper.seal}>
          <ShrinkToFit side={sealSizes[diaryPaper.seal]}>
            <AppText
              type="labelLg"
              weight="400"
              color={sealContentColors(colors, 'fill').text}
              style={styles.sealDate}
            >
              {`${String(month)}.${String(day)}`}
            </AppText>
          </ShrinkToFit>
        </Seal>
      </PatternView>
    </View>
  );
}

/** 인용한 질문의 모양(V82, V102). 왼쪽에 강조색 세로선을 긋습니다. */
export function Quote({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.quote}>
      <View
        testID="diary-quote-line"
        style={[styles.quoteLine, { backgroundColor: colors.actionPrimary }]}
      />
      <View style={styles.quoted}>{children}</View>
    </View>
  );
}

/** 저장할 때 엔진이 붙인 대표 태그. 종이 아래에 놓습니다. */
export const PaperTags = ({ tags }: { tags: readonly HanjaTagProps[] }) => (
  <View testID="diary-paper-tags" style={styles.tags}>
    {tags.map((tag) => (
      <HanjaTag key={tag.label} {...tag} />
    ))}
  </View>
);

/** 불러오는 중 종이. 쓰기에는 질문 자리가 있습니다. */
export function DiaryPaperSkeleton({
  variant,
  index = 0,
}: {
  variant: 'edit' | 'view';
  /** 첫 줄의 숨쉬기 순서. */
  index?: number;
}) {
  const { questionLines, bodyLines } = diaryPaper.skeleton;
  const hasQuestion = variant === 'edit';
  return (
    <SkeletonCard padding={diaryPaper.padding}>
      {hasQuestion && (
        <View style={styles.questionBone}>
          <SkeletonTextLines type="captionLg" lines={questionLines} index={index} />
        </View>
      )}
      <SkeletonTextLines
        type="sentenceBody"
        lines={bodyLines}
        index={index + (hasQuestion ? questionLines : 0)}
      />
      <View style={styles.seal} />
    </SkeletonCard>
  );
}

const styles = StyleSheet.create({
  paper: { padding: diaryPaper.padding, borderRadius: radii.lg },
  seal: {
    alignSelf: 'flex-end',
    width: sealSizes[diaryPaper.seal],
    height: sealSizes[diaryPaper.seal],
    marginTop: diaryPaper.sealGap,
  },
  sealDate: { fontVariant: ['tabular-nums'] },
  quote: { flexDirection: 'row', gap: diaryPaper.question.paddingStart },
  quoteLine: { width: diaryPaper.quoteLine.width, borderRadius: diaryPaper.quoteLine.radius },
  quoted: { flex: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: diaryPaper.tags.gap },
  questionBone: { marginBottom: space.s12 },
});
