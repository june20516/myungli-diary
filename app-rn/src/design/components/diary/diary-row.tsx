import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { ReaderGroupName } from '../../elements/reader-group';
import { Seal } from '../../elements/seal';
import { InkPressable } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { TextScaleLimit } from '../../text/text-scale';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';
import { SkeletonCard, SkeletonChip, SkeletonTextLines } from '../feedback/skeleton';
import { ScrollHint } from '../frame/scroll-hint';
import { DayKindTag, HanjaTag, type HanjaTagProps, hanjaTagSizes } from '../sentence/hanja-tag';
import { SentenceBlock, SentenceSkeleton } from '../sentence/sentence-block';

import { type DiaryEntry, DiaryEntryLines } from './diary-entries';

import { type CalendarDate, partsOfDate } from '@/core/clock/calendar-date';
import type { SlotId } from '@/core/ia/ia';
import { formatDate } from '@/core/l10n/date-format';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';

/** 일기 줄의 치수(`diary-row` `parts`). */
export const diaryRow = {
  dateColumn: { width: 44, textScaleMax: 1.3 },
  number: { size: 18, weight: '600', lineRatio: 1 },
  weekdayGap: space.s4,
  railWidth: 1.5,
  /** 한 편 카드에서 날의 성격과 미리보기, 미리보기와 태그 줄 사이. */
  single: { dayKindGap: space.s8, tagsGap: space.s12 },
  /** 묶음 카드에서 날의 성격과 줄들, 마지막 줄과 태그 줄 사이. */
  group: { dayKindGap: space.s4, tagsGap: space.s8 },
  tagGap: space.s8,
  skeleton: { dayKindWidth: 88, tagWidth: 72, weekdayWidth: 16 },
} as const;

/** 그날 날의 성격 태그. `loading`이면 자리를 잡아 두고, 없으면 그리지 않습니다. */
export type DiaryDayKind = Pick<Parameters<typeof DayKindTag>[0], 'kind' | 'label' | 'onPress'>;

interface DayProps {
  date: CalendarDate;
  dayKind?: DiaryDayKind | 'loading' | undefined;
  /** 그날 사주 기운 태그. 받은 순서대로 모두 그립니다(D115). */
  tags?: readonly HanjaTagProps[];
  /** 목록의 마지막 날이면 흐름 줄을 긋지 않습니다. */
  isLast?: boolean;
}

/**
 * 일기 목록에서 일기가 한 편인 날(`diary-row`의 `day`). 카드 전체가 버튼입니다.
 *
 * 스크린리더는 카드를 한 덩어리로 읽고, 카드 안 태그는 카드의 추가 동작으로 닿습니다.
 */
export function DiaryRow({
  date,
  excerpt,
  onPress,
  dayKind,
  tags = [],
  isLast = false,
  slotId,
}: DayProps & {
  excerpt: string;
  /** 그 일기를 엽니다. */
  onPress: () => void;
  slotId?: SlotId | undefined;
}) {
  const { a11yListSeparator } = useMessages();
  const dayKindTag = typeof dayKind === 'object' ? [dayKind] : [];
  const label = [
    useDateLabel(date),
    ...dayKindTag.map((tag) => tag.label),
    excerpt,
    ...tags.map((tag) => tag.label),
  ].join(a11yListSeparator);
  const actions = [...dayKindTag, ...tags].flatMap(({ label: name, onPress: open }) =>
    open ? [{ name, label: name, open }] : [],
  );
  return (
    <DayFrame date={date} isLast={isLast}>
      <InkPressable
        accessibilityLabel={label}
        accessibilityActions={actions.map(({ name, label: spoken }) => ({ name, label: spoken }))}
        onAccessibilityAction={({ nativeEvent }) => {
          void actions.find(({ name }) => name === nativeEvent.actionName)?.open();
        }}
        onPress={onPress}
        borderRadius={radii.lg}
        testID={slotId}
      >
        <View {...hiddenFromReader} style={!dayKind && styles.hugging}>
          <DiaryCard>
            <DayKindSlot dayKind={dayKind} gap={diaryRow.single.dayKindGap} />
            <SentenceBlock variant="preview" text={{ segments: [{ text: excerpt }] }} />
            <TagLine tags={tags} gap={diaryRow.single.tagsGap} />
          </DiaryCard>
        </View>
      </InkPressable>
    </DayFrame>
  );
}

/**
 * 일기가 두 편 이상인 날의 묶음 카드(`diary-row`의 `day` 묶음). 날의 성격과 태그는 한 번만 두고, 카드 대신 줄마다
 * 누릅니다.
 */
export function DiaryDayGroup({
  date,
  entries,
  dayKind,
  tags = [],
  isLast = false,
}: DayProps & {
  /** 쓴 순서. 다시 정렬하지 않습니다. */
  entries: readonly DiaryEntry[];
}) {
  const { a11yListSeparator } = useMessages();
  const dateLabel = useDateLabel(date);
  // 누를 수 있는 날의 성격 태그는 스스로 읽으므로, 누를 수 없을 때만 묶음 이름에 넣습니다.
  const isDayKindInName = typeof dayKind === 'object' && !dayKind.onPress;
  return (
    <DayFrame date={date} isLast={isLast}>
      <ReaderGroupName
        label={isDayKindInName ? dateLabel + a11yListSeparator + dayKind.label : dateLabel}
      />
      <DiaryCard>
        <View {...(isDayKindInName && hiddenFromReader)}>
          <DayKindSlot dayKind={dayKind} gap={diaryRow.group.dayKindGap} />
        </View>
        <DiaryEntryLines entries={entries} />
        <TagLine tags={tags} gap={diaryRow.group.tagsGap} />
      </DiaryCard>
    </DayFrame>
  );
}

const useDateLabel = (date: CalendarDate): string =>
  formatDate(useLanguage(), 'MMMMEEEEd', partsOfDate(date));

/** 날짜 열과 카드 자리. 날짜는 카드의 이름이 읽습니다. */
function DayFrame({
  date,
  isLast,
  children,
}: {
  date: CalendarDate;
  isLast: boolean;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const parts = partsOfDate(date);
  return (
    <View style={styles.frame}>
      <DateColumn
        number={
          <AppText
            type="bodyUi"
            {...diaryRow.number}
            numberOfLines={1}
            ellipsizeMode="clip"
            style={styles.number}
          >
            {parts.day}
          </AppText>
        }
        weekday={
          <AppText type="captionMd" color={colors.textSecondary}>
            {formatDate(useLanguage(), 'E', parts)}
          </AppText>
        }
        showsRail={!isLast}
      />
      <View style={styles.beside}>{children}</View>
    </View>
  );
}

/** 옅은 도장에 놓인 일 숫자, 요일, 다음 날까지 이어지는 흐름 줄(`rail.timeline`). */
function DateColumn({
  number,
  weekday,
  showsRail,
}: {
  number?: ReactNode;
  weekday: ReactNode;
  showsRail: boolean;
}) {
  const { colors } = useTheme();
  return (
    <TextScaleLimit max={diaryRow.dateColumn.textScaleMax}>
      <View {...hiddenFromReader} testID="diary-date" style={styles.dateColumn}>
        <Seal size="row" variant="soft">
          {number}
        </Seal>
        <View style={styles.weekday}>{weekday}</View>
        {showsRail && (
          <View
            testID="diary-rail"
            style={[styles.rail, { backgroundColor: colors.timelineLine }]}
          />
        )}
      </View>
    </TextScaleLimit>
  );
}

function DiaryCard({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View testID="diary-card" style={[styles.card, { backgroundColor: colors.bgSheet }]}>
      {children}
    </View>
  );
}

function DayKindSlot({ dayKind, gap }: Pick<DayProps, 'dayKind'> & { gap: number }) {
  if (dayKind === undefined) return null;
  return (
    <View style={[styles.dayKind, { marginBottom: gap }]}>
      {dayKind === 'loading' ? <DayKindBone /> : <DayKindTag {...dayKind} />}
    </View>
  );
}

const DayKindBone = ({ index = 0 }: { index?: number }) => (
  <SkeletonChip
    width={diaryRow.skeleton.dayKindWidth}
    height={hanjaTagSizes.regular.height}
    index={index}
  />
);

/** 사주 기운 태그 한 줄(V103). 넘치면 줄 안에서 가로로 밉니다. */
const TagLine = ({ tags, gap }: { tags: readonly HanjaTagProps[]; gap: number }) =>
  tags.length > 0 && (
    <View style={{ marginTop: gap }}>
      <ScrollHint showsArrows={false} testID="diary-tags">
        <View role="list" style={styles.tags}>
          {tags.map((tag) => (
            <View key={tag.label} role="listitem">
              <HanjaTag {...tag} />
            </View>
          ))}
        </View>
      </ScrollHint>
    </View>
  );

/** 일기 목록에서 달이 바뀌는 자리의 머리. */
export const DiaryMonthHeader = ({ label }: { label: string }) => (
  <AppText type="subtitle" accessibilityRole="header">
    {label}
  </AppText>
);

/** 불러오는 중 하루 자리. */
export function DiaryRowSkeleton({ index = 0 }: { index?: number }) {
  const { weekdayWidth, tagWidth } = diaryRow.skeleton;
  return (
    <View {...hiddenFromReader} style={styles.frame}>
      <DateColumn
        weekday={
          <View style={{ width: weekdayWidth }}>
            <SkeletonTextLines type="captionMd" width={1} index={index} />
          </View>
        }
        showsRail
      />
      <View style={styles.beside}>
        <SkeletonCard padding={space.s16}>
          <DayKindBone index={index} />
          <View
            style={{
              marginTop: diaryRow.single.dayKindGap,
              marginBottom: diaryRow.single.tagsGap,
            }}
          >
            <SentenceSkeleton variant="preview" index={index + 1} />
          </View>
          <SkeletonChip width={tagWidth} height={hanjaTagSizes.regular.height} index={index + 3} />
        </SkeletonCard>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { flexDirection: 'row', gap: space.s12 },
  beside: { flex: 1, marginBottom: space.s12 },
  dateColumn: { width: diaryRow.dateColumn.width, alignItems: 'center' },
  number: { fontVariant: ['tabular-nums'] },
  weekday: { marginTop: diaryRow.weekdayGap },
  rail: { flex: 1, width: diaryRow.railWidth },
  card: { padding: space.s16, borderRadius: radii.lg },
  // 날의 성격이 없는 카드는 내용만큼만 넓습니다. 누르는 면은 그대로 전체 폭입니다.
  hugging: { alignItems: 'flex-start' },
  dayKind: { alignItems: 'flex-start' },
  tags: { flexDirection: 'row', gap: diaryRow.tagGap },
});
