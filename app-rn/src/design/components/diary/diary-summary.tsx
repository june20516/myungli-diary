import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import type { SheetPress } from '../../elements/open-ring';
import { AppText } from '../../text/app-text';
import { type LineStyle, useBaselineMargins } from '../../text/line-metrics';
import { TextScaleLimit } from '../../text/text-scale';
import { useTheme } from '../../theme/theme';
import { type ColorTokens, radii, space } from '../../tokens/gen/tokens';
import { SkeletonTextLines } from '../feedback/skeleton';
import { tagGlyphs } from '../sentence/hanja-glyphs';
import { HanjaTag, HanjaTagSkeleton } from '../sentence/hanja-tag';

import type { components } from '@/core/api/gen/schema';
import { useMessages } from '@/core/l10n/messages-context';
import { dayKindName } from '@/core/l10n/saju-labels';

type Schemas = components['schemas'];
type DayKind = Schemas['DayKind'];
type DiaryStats = Schemas['DiaryStats'];
type Tag = Schemas['Tag'];

/** 회고 카드의 치수와 규칙(`diary-summary`). */
export const diarySummary = {
  /** 이보다 적게 썼으면 막대 대신 안내를 둡니다. */
  fewThreshold: 5,
  maxTags: 3,
  textScaleMax: 1.3,
  count: { size: 28, weight: '700', unitGap: space.s4 },
  nameWidth: 72,
  barHeight: 8,
  daysWidth: 28,
  rowMinHeight: 24,
  skeleton: { countWidth: 96, rows: 4, tags: 3 },
} as const;

/** 막대의 순서와 색(`parts.dayKinds` `order`, `fill`). */
export const dayKindBars = [
  { kind: 'yongsin_day', fill: 'badgeGoodBg' },
  { kind: 'gwiin_day', fill: 'badgeGwiinFg' },
  { kind: 'ordinary_day', fill: 'badgeOrdinaryBorder' },
  { kind: 'gisin_day', fill: 'badgeGisinFg' },
] as const satisfies readonly { kind: DayKind; fill: keyof ColorTokens }[];

/** 태그의 이름. 사전에 없으면 undefined이고, 그 태그는 그리지 않습니다. */
export type TagNameOf = (tag: Tag) => string | undefined;

const isDrawable = (tag: Tag, nameOf: TagNameOf): boolean =>
  nameOf(tag) !== undefined && tagGlyphs.has(tag.key);

/** 그리지 못해 건너뛴 태그의 키(이름이나 한자가 없음). 화면이 보고합니다(A112). */
export const skippedTagKeys = ({ topTags }: DiaryStats, nameOf: TagNameOf): string[] =>
  topTags.filter(({ tag }) => !isDrawable(tag, nameOf)).map(({ tag }) => tag.key);

/** 나 탭의 회고 카드(`diary-summary`, V76). 쓴 편수, 날의 성격 막대, 자주 붙은 태그입니다. */
export function DiarySummaryCard({
  stats,
  tagNameOf,
  onTagPress,
}: {
  stats: DiaryStats;
  tagNameOf: TagNameOf;
  /** 태그의 뜻 시트를 엽니다. */
  onTagPress: (tag: Tag) => ReturnType<SheetPress>;
}) {
  const { colors } = useTheme();
  const messages = useMessages();
  const { entryCount, dayKinds, topTags } = stats;
  const daysOf = (kind: DayKind) => dayKinds.find(({ dayKind }) => dayKind === kind)?.days ?? 0;
  const maxDays = Math.max(...dayKindBars.map(({ kind }) => daysOf(kind)));
  const tags = topTags
    .filter(({ tag }) => isDrawable(tag, tagNameOf))
    .sort((a, b) => b.days - a.days)
    .slice(0, diarySummary.maxTags);
  return (
    <Card>
      <CountLine count={entryCount} unit={messages.mySajuRecordCountUnit({ count: entryCount })} />
      {entryCount < diarySummary.fewThreshold ? (
        <AppText type="captionLg" color={colors.textSecondary} style={styles.notice}>
          {messages.mySajuRecordFew}
        </AppText>
      ) : (
        <>
          <Head>{messages.mySajuRecordDayKindHead}</Head>
          <View style={styles.bars}>
            {dayKindBars.map(({ kind, fill }) => (
              <BarRow
                key={kind}
                name={dayKindName(messages, kind)}
                days={daysOf(kind)}
                maxDays={maxDays}
                color={colors[fill]}
              />
            ))}
          </View>
        </>
      )}
      {tags.length > 0 && (
        <>
          <Head>{messages.mySajuRecordTagHead}</Head>
          <View style={styles.tags}>
            {tags.map(({ tag, days }) => (
              <HanjaTag
                key={tag.key}
                glyph={tagGlyphs.get(tag.key) ?? ''}
                label={tagNameOf(tag) ?? ''}
                trailing={String(days)}
                onPress={() => onTagPress(tag)}
              />
            ))}
          </View>
        </>
      )}
    </Card>
  );
}

function Card({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <TextScaleLimit max={diarySummary.textScaleMax}>
      <View testID="diary-summary" style={[styles.card, { backgroundColor: colors.bgSheet }]}>
        {children}
      </View>
    </TextScaleLimit>
  );
}

const countLine: LineStyle = { type: 'bodyUi', size: diarySummary.count.size };
const unitLine: LineStyle = { type: 'labelLg' };

function CountLine({ count, unit }: { count: number; unit: string }) {
  const [belowCount, belowUnit] = useBaselineMargins(countLine, unitLine);
  return (
    <View accessible accessibilityLabel={`${String(count)} ${unit}`} style={styles.count}>
      <AppText
        type="bodyUi"
        size={diarySummary.count.size}
        weight={diarySummary.count.weight}
        style={{ fontVariant: ['tabular-nums'], marginBottom: belowCount }}
      >
        {count}
      </AppText>
      <AppText type="labelLg" style={{ marginBottom: belowUnit }}>
        {unit}
      </AppText>
    </View>
  );
}

function Head({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <AppText type="labelMd" color={colors.textSecondary} style={styles.head}>
      {children}
    </AppText>
  );
}

/** 날의 성격 한 줄. 막대는 네 줄 가운데 가장 큰 수에 대한 비율이고, 이름과 수만 읽습니다. */
function BarRow({
  name,
  days,
  maxDays,
  color,
}: {
  name: string;
  days: number;
  maxDays: number;
  color: string;
}) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityLabel={`${name} ${String(days)}`} style={styles.row}>
      <AppText type="labelMd" style={styles.name}>
        {name}
      </AppText>
      <View testID="bar-track" style={[styles.track, { backgroundColor: colors.bgBase }]}>
        {days > 0 && (
          <View
            testID="bar-fill"
            style={[
              styles.fill,
              { width: `${String((days / maxDays) * 100)}%`, backgroundColor: color },
            ]}
          />
        )}
      </View>
      <AppText type="numericTable" style={styles.days}>
        {days}
      </AppText>
    </View>
  );
}

/** 불러오는 중 회고 카드. 머리 글자는 바로 보입니다. */
export function DiarySummarySkeleton() {
  const { mySajuRecordDayKindHead, mySajuRecordTagHead } = useMessages();
  const { countWidth, rows, tags } = diarySummary.skeleton;
  return (
    <View {...hiddenFromReader}>
      <Card>
        <View style={{ width: countWidth }}>
          <SkeletonTextLines {...countLine} width={1} />
        </View>
        <Head>{mySajuRecordDayKindHead}</Head>
        <SkeletonTextLines lines={rows} type="labelMd" width={1} />
        <Head>{mySajuRecordTagHead}</Head>
        <View style={styles.tags}>
          {Array.from({ length: tags }, (_, index) => (
            <HanjaTagSkeleton key={index} index={index} />
          ))}
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.s16, borderRadius: radii.lg },
  count: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    alignSelf: 'flex-start',
    gap: diarySummary.count.unitGap,
  },
  notice: { marginTop: space.s12 },
  head: { marginTop: space.s16, marginBottom: space.s8 },
  bars: { gap: space.s8 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: diarySummary.rowMinHeight },
  name: { width: diarySummary.nameWidth },
  track: { flex: 1, height: diarySummary.barHeight, borderRadius: radii.full },
  fill: { height: diarySummary.barHeight, borderRadius: radii.full },
  days: {
    width: diarySummary.daysWidth,
    marginStart: space.s12,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s8 },
});
