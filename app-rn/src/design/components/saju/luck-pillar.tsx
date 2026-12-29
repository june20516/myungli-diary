import { StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { OHAENG_TEXT_SCALE_MAX, OhaengCell, ohaengCellSizes } from '../../elements/ohaeng';
import type { SheetPress } from '../../elements/open-ring';
import { ReaderGroupName } from '../../elements/reader-group';
import { SkeletonBone } from '../../elements/skeleton-bone';
import { HighlightCurrent } from '../../elements/surfaces';
import { StatusTag } from '../../elements/tags';
import { stackedHitSlop } from '../../interaction/hit-slop';
import { AppText } from '../../text/app-text';
import { FittedLine } from '../../text/fitted-line';
import { useLineMetrics } from '../../text/line-metrics';
import { TextScaleLimit } from '../../text/text-scale';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';
import { TermToken } from '../sentence/term-token';

import { type LuckLabel, LuckLabelView } from './luck-label';
import { type TagEdge, TagSlot } from './tag-slot';

import type { components } from '@/core/api/gen/schema';

type FiveElement = components['schemas']['FiveElement'];

/** 기둥의 치수(`luck-pillar` `parts`). 꼬리표는 기둥 둘과 그 사이만큼 넓어질 수 있습니다. */
export const luckPillar = {
  width: 52,
  padding: space.s4,
  gap: space.s4,
  tagMaxWidth: 52 * 2 + space.s4,
  tenGodSkeletonWidth: 36,
} as const;

/** 기둥 안에서 라벨이 놓이는 폭. */
const INNER_WIDTH = luckPillar.width - luckPillar.padding * 2;

/** 대운이나 세운의 간지. 천간과 지지의 오행과 한자입니다. */
export interface LuckGanji {
  readonly stem: { readonly element: FiveElement; readonly hanja: string };
  readonly branch: { readonly element: FiveElement; readonly hanja: string };
}

/** 라벨이 놓이는 줄: 천간 십성, 지지 십성, 12운성. */
export type LabelRow = 'tenGod' | 'branchTenGod' | 'twelveStage';

/** 칸 아래에 쌓이는 라벨 줄. */
const rowsBelowCells: readonly LabelRow[] = ['branchTenGod', 'twelveStage'];

/** 지지 십성과 12운성의 간격. */
const STAGE_GAP = space.s2;

export interface LuckPillarColumnProps {
  pillar: LuckGanji;
  /** 맨 위의 나이나 연도. */
  top: string;
  labels: Partial<Record<LabelRow, LuckLabel | undefined>>;
  /** 맨 아래의 시작 연도. 대운에만 있습니다. */
  startYear?: string;
  /** 지금 대운이나 올해 세운인지. */
  isCurrent: boolean;
  /** 지금임을 알리는 꼬리표. 지금이 아닌 기둥도 자리는 남깁니다. */
  currentTag: string;
  tagEdge: TagEdge;
  /** 묶음을 읽는 이름. 누를 수 있는 라벨은 따로 읽으므로 넣지 않습니다. */
  spoken: string;
  /** 같은 줄의 기둥들과 맞춘 라벨 줄의 높이. 없는 줄은 그리지 않습니다. */
  rowHeights: Partial<Record<LabelRow, number>>;
  onLabelHeight: (row: LabelRow, height: number) => void;
}

/** 사주 표의 대운과 세운 기둥(`luck-pillar`의 `column`, V77, V90). */
export function LuckPillarColumn({
  pillar,
  top,
  labels,
  startYear,
  isCurrent,
  currentTag,
  tagEdge,
  spoken,
  rowHeights,
  onLabelHeight,
}: LuckPillarColumnProps) {
  const { colors } = useTheme();
  const labelsBelow = rowsBelowCells.filter((row) => rowHeights[row] !== undefined && labels[row]);
  const labelRow = (row: LabelRow) => {
    const minHeight = rowHeights[row];
    if (minHeight === undefined) return null;
    const label = labels[row];
    return (
      <View testID={`label-row-${row}`} style={[labelRowStyles[row], { minHeight }]}>
        {label && (
          <RowLabel
            label={label}
            stack={
              row === 'tenGod'
                ? { index: 0, count: 1 }
                : { index: labelsBelow.indexOf(row), count: labelsBelow.length }
            }
            onHeight={(height) => {
              onLabelHeight(row, height);
            }}
          />
        )}
      </View>
    );
  };
  const body = (
    <>
      <View {...hiddenFromReader} style={styles.top}>
        <FittedLine>
          <AppText
            type="numericTable"
            color={isCurrent ? colors.actionPrimary : colors.textSecondary}
            {...(isCurrent && { weight: '700' })}
          >
            {top}
          </AppText>
        </FittedLine>
      </View>
      {labelRow('tenGod')}
      <GanjiCells {...pillar} maxWidth={INNER_WIDTH} />
      {labelRow('branchTenGod')}
      {labelRow('twelveStage')}
      {startYear !== undefined && (
        <AppText {...hiddenFromReader} type="numericTable" color={colors.textSecondary}>
          {startYear}
        </AppText>
      )}
    </>
  );
  return (
    <TextScaleLimit max={OHAENG_TEXT_SCALE_MAX}>
      <View style={styles.pillar}>
        <ReaderGroupName label={isCurrent ? `${spoken}, ${currentTag}` : spoken} />
        {isCurrent ? (
          <HighlightCurrent style={[styles.column, styles.highlight]}>{body}</HighlightCurrent>
        ) : (
          <View style={styles.column}>{body}</View>
        )}
        <TagSlot
          label={currentTag}
          isVisible={isCurrent}
          width={luckPillar.width}
          maxWidth={luckPillar.tagMaxWidth}
          edge={tagEdge}
        />
      </View>
    </TextScaleLimit>
  );
}

function RowLabel({
  label,
  stack,
  onHeight,
}: {
  label: LuckLabel;
  /** 위아래로 붙은 라벨 가운데의 순서. 누르는 자리가 이웃의 글자를 덮지 않게 합니다. */
  stack: { index: number; count: number };
  onHeight: (height: number) => void;
}) {
  const { height } = useLineMetrics({ type: 'captionMd' });
  return (
    <View {...(!label.onPress && hiddenFromReader)}>
      <LuckLabelView
        label={label}
        width={INNER_WIDTH}
        hitSlop={stackedHitSlop(height, { ...stack, gap: STAGE_GAP })}
        onHeight={onHeight}
      />
    </View>
  );
}

const GanjiCells = ({ stem, branch, maxWidth }: LuckGanji & { maxWidth?: number }) => (
  <View style={styles.cells}>
    <OhaengCell {...stem} size="small" {...(maxWidth !== undefined && { maxWidth })} />
    <OhaengCell {...branch} size="small" {...(maxWidth !== undefined && { maxWidth })} />
  </View>
);

/** 나 탭의 지금 대운과 올해 세운 한 줄(`luck-pillar`의 `compact`). 두 줄 모두 지금이라 강조 바탕이 없습니다. */
export function LuckPillarCompact({
  pillar,
  tag,
  kind,
  period,
  tenGods,
  spoken,
}: {
  pillar: LuckGanji;
  /** "지금"이나 "올해". */
  tag: string;
  /** "대운"이나 "세운". */
  kind: LuckLabel;
  period: string;
  /** 천간과 지지의 십성. 세운은 천간뿐입니다. */
  tenGods: readonly LuckLabel[];
  spoken: string;
}) {
  const { colors } = useTheme();
  return (
    <TextScaleLimit max={OHAENG_TEXT_SCALE_MAX}>
      <View style={styles.compact}>
        <ReaderGroupName label={spoken} />
        <GanjiCells {...pillar} />
        <View style={styles.info}>
          <View style={[styles.chips, styles.head]}>
            <View {...hiddenFromReader}>
              <StatusTag label={tag} />
            </View>
            <Chip {...kind} />
          </View>
          <AppText
            {...hiddenFromReader}
            type="captionLg"
            color={colors.textSecondary}
            style={styles.period}
          >
            {period}
          </AppText>
          {tenGods.length > 0 && (
            <View style={styles.chips}>
              {tenGods.map((god, index) => (
                <Chip key={index} {...god} />
              ))}
            </View>
          )}
        </View>
      </View>
    </TextScaleLimit>
  );
}

function Chip({ text, onPress }: { text: string; onPress?: SheetPress | undefined }) {
  const { colors } = useTheme();
  if (onPress) return <TermToken label={text} onPress={onPress} />;
  return (
    <AppText {...hiddenFromReader} type="captionMd" color={colors.textSecondary}>
      {text}
    </AppText>
  );
}

/** 불러오는 중 `compact`: 칸 둘과 십성 칩. */
export function LuckPillarSkeleton({ index = 0 }: { index?: number }) {
  const { lineHeight } = useTheme().type.captionMd;
  return (
    <View style={styles.compact}>
      <View style={styles.cells}>
        <CellBone index={index} />
        <CellBone index={index + 1} />
      </View>
      <SkeletonBone
        width={luckPillar.tenGodSkeletonWidth}
        height={lineHeight}
        borderRadius={radii.full}
        index={index + 2}
      />
    </View>
  );
}

/** 불러오는 중 `column`: 천간 십성 칩과 칸 둘. */
export function LuckPillarColumnSkeleton({ index = 0 }: { index?: number }) {
  const { lineHeight } = useTheme().type.captionMd;
  return (
    <View testID="luck-pillar-skeleton" style={styles.columnSkeleton}>
      <SkeletonBone
        width={luckPillar.tenGodSkeletonWidth}
        height={lineHeight}
        borderRadius={radii.xs}
        index={index}
      />
      <CellBone index={index + 1} />
      <CellBone index={index + 2} />
    </View>
  );
}

const CellBone = ({ index }: { index: number }) => (
  <SkeletonBone
    width={ohaengCellSizes.small.width}
    height={ohaengCellSizes.small.height}
    borderRadius={radii.sm}
    index={index}
  />
);

const styles = StyleSheet.create({
  pillar: { width: luckPillar.width, gap: luckPillar.gap },
  column: { alignItems: 'center', gap: luckPillar.gap, padding: luckPillar.padding },
  highlight: { borderRadius: radii.md, overflow: 'hidden' },
  columnSkeleton: { width: luckPillar.width, alignItems: 'center', gap: luckPillar.gap },
  top: { alignSelf: 'stretch' },
  cells: { gap: space.s4 },
  compact: { flexDirection: 'row', alignItems: 'flex-start', gap: space.s12 },
  info: { flex: 1, alignItems: 'flex-start', gap: space.s4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s4 },
  head: { alignItems: 'center' },
  period: { fontVariant: ['tabular-nums'] },
});

/** 칸 위의 라벨은 칸 쪽인 아래에, 칸 아래의 라벨은 위에 붙입니다. */
const labelRowStyles = StyleSheet.create({
  tenGod: { alignItems: 'center', justifyContent: 'flex-end' },
  branchTenGod: { alignItems: 'center' },
  twelveStage: { alignItems: 'center', marginTop: STAGE_GAP - luckPillar.gap },
});
