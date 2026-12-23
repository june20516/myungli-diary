import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Line } from 'react-native-svg';

import { AppIcon } from '../../elements/app-icon';
import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { Vector } from '../../elements/vector';
import { InkPressable } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { type LineStyle, useBaselineMargins } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';
import { iconSizes, radii, space } from '../../tokens/gen/tokens';
import { SkeletonTextLines } from '../feedback/skeleton';
import { SentenceBlock, sentenceBlockVariants } from '../sentence/sentence-block';

import type { components } from '@/core/api/gen/schema';
import type { SlotId } from '@/core/ia/ia';
import { formatTime24 } from '@/core/l10n/date-format';
import { useMessages } from '@/core/l10n/messages-context';

/** 일기 한 편의 줄(`diary-row` `parts.entry`)과 오늘 화면 바탕의 치수. */
export const diaryEntry = {
  minHeight: 48,
  paddingY: space.s12,
  timeGap: space.s12,
  previewMaxLines: 1,
  chevronGap: space.s8,
  divider: { width: 1, dashLength: 4, dashGap: 3 },
  card: { paddingX: space.s16, paddingY: space.s4, marginTop: space.s12 },
  skeleton: { rows: 2, timeWidth: 48 },
} as const;

/** 같은 날 일기 한 편. 시각은 고친 때가 아니라 쓴 때입니다. */
export type DiaryEntry = Pick<
  components['schemas']['DiarySummary'],
  'id' | 'createdAt' | 'excerpt'
> & {
  /** 그 일기를 엽니다. */
  onPress: () => void;
};

const timeLine = { type: 'captionMd' } as const satisfies LineStyle;

/** 일기 한 편의 줄: 시각, 한 줄 미리보기, 꺾쇠. 시각은 언어와 상관없이 기기 시간대의 `HH:mm`입니다(V46). */
export function DiaryEntryLine({
  createdAt,
  excerpt,
  onPress,
  showsDivider = false,
  slotId,
}: Omit<DiaryEntry, 'id'> & {
  /** 줄 위의 점선. 줄과 줄 사이에만 둡니다. */
  showsDivider?: boolean;
  slotId?: SlotId | undefined;
}) {
  const { colors } = useTheme();
  const { a11yListSeparator } = useMessages();
  const written = new Date(createdAt);
  const time = formatTime24({ hour: written.getHours(), minute: written.getMinutes() });
  const firstLine =
    excerpt
      .split('\n')
      .find((line) => line.trim() !== '')
      ?.trim() ?? '';
  const [belowTime, belowPreview] = useBaselineMargins(
    timeLine,
    sentenceBlockVariants.preview.line,
  );
  return (
    <InkPressable
      accessibilityLabel={firstLine === '' ? time : time + a11yListSeparator + firstLine}
      onPress={onPress}
      testID={slotId}
    >
      {showsDivider && <DashedDivider />}
      <View style={styles.line}>
        <View style={styles.texts}>
          <AppText
            {...timeLine}
            color={colors.textSecondary}
            numberOfLines={1}
            ellipsizeMode="clip"
            style={{ fontVariant: ['tabular-nums'], marginBottom: belowTime }}
          >
            {time}
          </AppText>
          <View style={[styles.preview, { marginBottom: belowPreview }]}>
            <SentenceBlock
              variant="preview"
              // 본문이 비어도 한 줄 높이를 지킵니다.
              text={{ segments: [{ text: firstLine === '' ? ' ' : firstLine }] }}
              maxLines={diaryEntry.previewMaxLines}
            />
          </View>
        </View>
        <AppIcon name="caretRight" size={iconSizes.s16} color={colors.textSecondary} />
      </View>
    </InkPressable>
  );
}

function DashedDivider() {
  const { timelineEntry } = useTheme().colors;
  const { width, dashLength, dashGap } = diaryEntry.divider;
  return (
    <View testID="diary-entry-divider" pointerEvents="none" style={styles.divider}>
      <Vector width="100%" height={width}>
        <Line
          x1={0}
          x2="100%"
          y1={width / 2}
          y2={width / 2}
          stroke={timelineEntry}
          strokeWidth={width}
          strokeDasharray={[dashLength, dashGap]}
        />
      </Vector>
    </View>
  );
}

/** 줄들을 받은 순서(쓴 순서)대로 놓고 사이에만 점선을 긋습니다. */
export const DiaryEntryLines = ({ entries }: { entries: readonly DiaryEntry[] }) => (
  <View>
    {entries.map(({ id, ...entry }, index) => (
      <DiaryEntryLine key={id} {...entry} showsDivider={index > 0} />
    ))}
  </View>
);

/** 놓이는 바탕. 오늘 화면은 카드(`card`) 안에, 그날 시트는 시트에 바로(`plain`) 놓습니다. */
export type DiaryEntriesSurface = 'card' | 'plain';

/** 오늘 화면과 그날 시트의 같은 날 일기들(`diary-row`의 `entries`). 비면 바탕도 그리지 않습니다. */
export const DiaryEntries = ({
  entries,
  surface,
}: {
  entries: readonly DiaryEntry[];
  surface: DiaryEntriesSurface;
}) =>
  entries.length > 0 && (
    <Surface surface={surface}>
      <DiaryEntryLines entries={entries} />
    </Surface>
  );

function Surface({ surface, children }: { surface: DiaryEntriesSurface; children: ReactNode }) {
  const { colors } = useTheme();
  if (surface === 'plain') return children;
  return (
    <View testID="diary-entries-card" style={[styles.card, { backgroundColor: colors.bgSheet }]}>
      {children}
    </View>
  );
}

/** 불러오는 중 같은 날 일기들의 자리. */
export const DiaryEntriesSkeleton = ({ surface }: { surface: DiaryEntriesSurface }) => (
  <View {...hiddenFromReader}>
    <Surface surface={surface}>
      {Array.from({ length: diaryEntry.skeleton.rows }, (_, index) => (
        <View key={index} style={styles.line}>
          <View style={{ width: diaryEntry.skeleton.timeWidth }}>
            <SkeletonTextLines {...timeLine} width={1} index={index} />
          </View>
          <View style={styles.previewBone}>
            <SkeletonTextLines type="sentenceBody" width={1} index={index + 1} />
          </View>
        </View>
      ))}
    </Surface>
  </View>
);

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: diaryEntry.minHeight,
    paddingVertical: diaryEntry.paddingY,
  },
  texts: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: diaryEntry.timeGap,
    marginEnd: diaryEntry.chevronGap,
  },
  preview: { flex: 1 },
  previewBone: {
    flex: 1,
    marginStart: diaryEntry.timeGap,
    marginEnd: diaryEntry.chevronGap + iconSizes.s16,
  },
  divider: { position: 'absolute', top: 0, start: 0, end: 0 },
  card: {
    marginTop: diaryEntry.card.marginTop,
    paddingHorizontal: diaryEntry.card.paddingX,
    paddingVertical: diaryEntry.card.paddingY,
    borderRadius: radii.lg,
  },
});
