import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppIcon, iconSizeBeside } from '../../elements/app-icon';
import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { ListDivider } from '../../elements/surfaces';
import { MIN_TARGET } from '../../interaction/hit-slop';
import { InkPressable } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { useFirstBaselineMargins, useLineMetrics } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';
import { SentenceBlock, sentenceBlockVariants } from '../sentence/sentence-block';

import type { components } from '@/core/api/gen/schema';

/** 태그 문장 목록의 치수(`tag-sentence-list` `parts`). */
export const tagSentenceList = {
  headGap: space.s8,
  rowPadding: space.s12,
  labelWidth: 52,
  labelGap: space.s8,
  diaryLink: { marginTop: space.s16, caretGap: space.s2 },
} as const;

/** 그 태그에서 나온 오늘 문장. */
export interface TagSentence {
  /** "보조 문장"이나 "오늘의 질문". */
  readonly kindLabel: string;
  readonly text: components['schemas']['RenderedText'];
}

/** "이 기운에서 나온 오늘 문장" 목록(`tag-sentence-list`, D108)과 그 태그가 붙은 일기로 가는 링크. */
export function TagSentenceList({
  title,
  items,
  emptyText,
  diaryLinkLabel,
  onDiaryLink,
}: {
  title: string;
  items: readonly TagSentence[];
  /** 문장이 없을 때의 안내. */
  emptyText: string;
  diaryLinkLabel: string;
  onDiaryLink: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View>
      <AppText
        accessibilityRole="header"
        type="labelMd"
        color={colors.textSecondary}
        style={styles.title}
      >
        {title}
      </AppText>
      {items.length === 0 && (
        <AppText type="bodyUi" color={colors.textSecondary}>
          {emptyText}
        </AppText>
      )}
      {items.map((item, index) => (
        <Fragment key={index}>
          {index > 0 && <ListDivider inset={0} />}
          <Row {...item} />
        </Fragment>
      ))}
      <DiaryLink label={diaryLinkLabel} onPress={onDiaryLink} />
    </View>
  );
}

/** 이름과 문장 한 줄. 첫 줄의 기준선을 맞추고 한 번에 읽습니다. */
function Row({ kindLabel, text }: TagSentence) {
  const { colors } = useTheme();
  const [labelTop, sentenceTop] = useFirstBaselineMargins(
    { type: 'captionMd' },
    sentenceBlockVariants.body.line,
  );
  const spoken = [kindLabel, text.segments.map((segment) => segment.text).join('')].join(', ');
  return (
    <View accessible accessibilityLabel={spoken}>
      <View {...hiddenFromReader} style={styles.row}>
        <View testID="tag-sentence-label" style={[styles.label, { marginTop: labelTop }]}>
          <AppText type="captionMd" color={colors.textSecondary}>
            {kindLabel}
          </AppText>
        </View>
        <View style={[styles.sentence, { marginTop: sentenceTop }]}>
          <SentenceBlock variant="body" text={text} />
        </View>
      </View>
    </View>
  );
}

/** 누르는 자리 44를 배치에 담고, 보이는 위 간격이 그대로이게 여백에서 뺍니다. */
function DiaryLink({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors, type } = useTheme();
  const { height } = useLineMetrics({ type: 'labelLg' });
  const inset = Math.max(0, (MIN_TARGET - height) / 2);
  return (
    <InkPressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={onPress}
      inkColor={colors.actionPrimary}
      borderRadius={radii.sm}
      style={[styles.diaryLink, { marginTop: tagSentenceList.diaryLink.marginTop - inset }]}
    >
      <AppText type="labelLg" color={colors.actionPrimary} style={styles.diaryLinkLabel}>
        {label}
      </AppText>
      <AppIcon
        name="caretRight"
        size={iconSizeBeside(type.labelLg.fontSize)}
        color={colors.actionPrimary}
        scalesWithText
      />
    </InkPressable>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: tagSentenceList.headGap },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: tagSentenceList.labelGap,
    paddingVertical: tagSentenceList.rowPadding,
  },
  label: { width: tagSentenceList.labelWidth },
  sentence: { flex: 1 },
  diaryLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minHeight: MIN_TARGET,
    gap: tagSentenceList.diaryLink.caretGap,
  },
  diaryLinkLabel: { flexShrink: 1 },
});
