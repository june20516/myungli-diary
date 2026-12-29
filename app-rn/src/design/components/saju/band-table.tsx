import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { OHAENG_TEXT_SCALE_MAX, StemChip, stemChipSize } from '../../elements/ohaeng';
import type { SheetPress } from '../../elements/open-ring';
import { ReaderGroupName } from '../../elements/reader-group';
import { SKELETON_LINE_HEIGHT, SkeletonBone } from '../../elements/skeleton-bone';
import { HighlightCurrent } from '../../elements/surfaces';
import { MeTag } from '../../elements/tags';
import { stackedHitSlop } from '../../interaction/hit-slop';
import { AppText } from '../../text/app-text';
import { useLineMetrics } from '../../text/line-metrics';
import { TextScaleLimit } from '../../text/text-scale';
import { useInlineFrames } from '../../text/use-inline-frames';
import { useTheme } from '../../theme/theme';
import { borders, radii, space } from '../../tokens/gen/tokens';
import { TermToken } from '../sentence/term-token';

import { type LuckLabel, LuckLabelView } from './luck-label';
import { pillarNames, type PillarPosition, pillarPositions } from './pillar-position';

import type { components } from '@/core/api/gen/schema';
import type { Messages } from '@/core/l10n/messages';
import { useMessages } from '@/core/l10n/messages-context';

/** 띠 표의 치수(`band-table` `parts`). */
export const bandTable = {
  paddingX: space.s12,
  paddingY: space.s4,
  cell: { paddingTop: space.s8, paddingBottom: space.s12, paddingX: 2 },
  stackGap: space.s4,
  stemGap: space.s4,
  empty: { width: 12, height: 1 },
  labelSkeleton: { width: 36, height: SKELETON_LINE_HEIGHT + space.s4 },
} as const;

/** 띠: 지장간, 12운성, 신살. 위에서부터 이 순서입니다. */
export const bandKinds = ['hiddenStems', 'twelveStages', 'shinsal'] as const;

export type BandKind = (typeof bandKinds)[number];

/** 띠의 이름. */
export const bandNames = (m: Messages): Record<BandKind, string> => ({
  hiddenStems: m.manseRowHiddenStems,
  twelveStages: m.manseRowTwelveStages,
  shinsal: m.manseRowShinsal,
});

/** 지장간 하나. */
export interface HiddenStem {
  readonly element: components['schemas']['FiveElement'];
  readonly hanja: string;
  /** 한자와 독음을 읽는 글. */
  readonly spoken: string;
  readonly tenGod?: LuckLabel | undefined;
}

/** 기둥 하나의 띠 값. */
export interface BandValues {
  readonly hiddenStems: readonly HiddenStem[];
  readonly twelveStage?: LuckLabel | undefined;
  readonly shinsal: readonly LuckLabel[];
}

/**
 * 네 기둥의 띠 표(`band-table`, V89). 열 구분선과 일주 바탕이 모든 띠를 지나고, 띠 이름 줄만 그 위를 덮습니다.
 */
export function BandTable({
  columns,
  onBandPress,
}: {
  /** 기둥의 값. 태어난 시간을 모르면 시주가 null이고 모두 빈 칸입니다. */
  columns: Readonly<Record<PillarPosition, BandValues | null>>;
  /** 띠의 설명 시트를 엽니다. */
  onBandPress: (kind: BandKind) => ReturnType<SheetPress>;
}) {
  const m = useMessages();
  return (
    <BandFrame name={m.manseTableLabel} onBandPress={onBandPress}>
      {(kind, position, width) => (
        <Cell
          name={`${bandNames(m)[kind]}, ${pillarNames(m)[position]}`}
          kind={kind}
          values={columns[position]}
          width={width}
        />
      )}
    </BandFrame>
  );
}

/** 불러오는 중. 기둥 이름, 띠 이름, 구분선, 일주 바탕은 바로 보이고 칸만 뼈입니다. */
export const BandTableSkeleton = () => (
  <BandFrame name={useMessages().manseTableLabel} onBandPress={() => undefined}>
    {(kind, position) => (
      <CellBones
        hasStem={kind === 'hiddenStems'}
        index={bandKinds.indexOf(kind) * 4 + pillarPositions.indexOf(position)}
      />
    )}
  </BandFrame>
);

function BandFrame({
  name,
  onBandPress,
  children,
}: {
  name: string;
  onBandPress: (kind: BandKind) => ReturnType<SheetPress>;
  children: (kind: BandKind, position: PillarPosition, width: number | undefined) => ReactNode;
}) {
  const m = useMessages();
  const { colors } = useTheme();
  const { frames, box, inlineRef } = useInlineFrames();
  const cellWidth = frames.grid && frames.grid.width / 4 - bandTable.cell.paddingX * 2;
  const line = { borderColor: colors.line };
  return (
    <TextScaleLimit max={OHAENG_TEXT_SCALE_MAX}>
      <View style={[styles.card, { backgroundColor: colors.bgSheet }]}>
        <ReaderGroupName label={name} />
        <View {...box}>
          <View ref={inlineRef('grid')} pointerEvents="none" style={styles.grid}>
            {pillarPositions.map((position, index) =>
              position === 'day' ? (
                <HighlightCurrent key={position} style={styles.column}>
                  {null}
                </HighlightCurrent>
              ) : (
                <View
                  key={position}
                  testID="column-line"
                  style={[styles.column, index > 0 && styles.columnLine, line]}
                />
              ),
            )}
          </View>
          <View style={styles.row}>
            {pillarPositions.map((position) => (
              <ColumnHeader key={position} position={position} />
            ))}
          </View>
          {bandKinds.map((kind) => (
            <View key={kind}>
              <View
                testID="band-header"
                style={[styles.bandHeader, { backgroundColor: colors.bgSheet }, line]}
              >
                <TermToken label={bandNames(m)[kind]} onPress={() => onBandPress(kind)} />
              </View>
              <View style={styles.row}>
                {pillarPositions.map((position) => (
                  <View key={position} style={styles.cell}>
                    {children(kind, position, cellWidth)}
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
      </View>
    </TextScaleLimit>
  );
}

/** 기둥 이름. 일주는 '나' 꼬리표가 붙고, 한 줄에 들지 않으면 꼬리표가 내려갑니다. */
function ColumnHeader({ position }: { position: PillarPosition }) {
  const m = useMessages();
  const { colors } = useTheme();
  const isDay = position === 'day';
  return (
    <View style={styles.header}>
      <AppText
        type="captionMd"
        color={isDay ? colors.actionPrimary : colors.textSecondary}
        style={styles.centered}
        {...(isDay && { weight: '700', numberOfLines: 1, ellipsizeMode: 'clip' })}
      >
        {pillarNames(m)[position]}
      </AppText>
      {isDay && (
        <View {...hiddenFromReader}>
          <MeTag label={m.sajuTagMe} />
        </View>
      )}
    </View>
  );
}

function Cell({
  name,
  kind,
  values,
  width,
}: {
  /** 띠와 기둥의 이름. */
  name: string;
  kind: BandKind;
  values: BandValues | null;
  width: number | undefined;
}) {
  const content = values && contentOf(kind, values, width);
  if (!content) return <EmptyCell name={name} kind={kind} />;
  // 누를 수 없는 12운성은 칸 이름과 한 번에 읽습니다. 누를 수 있으면 칩이 따로 읽습니다.
  const stage = kind === 'twelveStages' ? values.twelveStage : undefined;
  if (stage && !stage.onPress) {
    return (
      <View accessible accessibilityLabel={`${name}, ${stage.text}`}>
        {content}
      </View>
    );
  }
  return (
    <>
      <ReaderGroupName label={name} />
      {content}
    </>
  );
}

function contentOf(kind: BandKind, values: BandValues, width: number | undefined): ReactNode {
  const { hiddenStems, twelveStage, shinsal } = values;
  switch (kind) {
    case 'hiddenStems':
      return hiddenStems.length > 0 && <HiddenStems stems={hiddenStems} width={width} />;
    case 'twelveStages':
      return twelveStage && <LuckLabelView label={twelveStage} width={width} />;
    case 'shinsal':
      return shinsal.length > 0 && <Shinsal labels={shinsal} width={width} />;
  }
}

/** 지장간마다 오행 색 칩과 십성 한 줄을 쌓습니다. */
function HiddenStems({
  stems,
  width,
}: {
  stems: readonly HiddenStem[];
  width: number | undefined;
}) {
  const hitSlopOf = useStackedHitSlop(stems.length);
  const labelWidth = width && width - stemChipSize.side - bandTable.stemGap;
  return (
    <View style={styles.stack}>
      {stems.map(({ spoken, tenGod, ...stem }, index) => (
        <View key={index} style={styles.hiddenStem}>
          <ReaderGroupName label={spoken} />
          <StemChip {...stem} />
          {tenGod && <LuckLabelView label={tenGod} width={labelWidth} hitSlop={hitSlopOf(index)} />}
        </View>
      ))}
    </View>
  );
}

/** 걸린 신살을 모두 쌓습니다(V121). */
function Shinsal({ labels, width }: { labels: readonly LuckLabel[]; width: number | undefined }) {
  const hitSlopOf = useStackedHitSlop(labels.length);
  return (
    <View style={styles.stack}>
      {labels.map((label, index) => (
        <LuckLabelView key={index} label={label} width={width} hitSlop={hitSlopOf(index)} />
      ))}
    </View>
  );
}

function useStackedHitSlop(count: number) {
  const { height } = useLineMetrics({ type: 'captionMd' });
  return (index: number) => stackedHitSlop(height, { index, count, gap: bandTable.stackGap });
}

/** 값이 없는 칸의 짧은 선. 이웃 칸 첫 줄의 가운데와 높이가 같습니다(V101). */
function EmptyCell({ name, kind }: { name: string; kind: BandKind }) {
  const { colors } = useTheme();
  const { bandTableEmptyCell } = useMessages();
  const { height: labelHeight } = useLineMetrics({ type: 'captionMd' });
  const height = kind === 'hiddenStems' ? stemChipSize.side : labelHeight;
  return (
    <View
      testID="empty-cell"
      accessible
      accessibilityLabel={`${name}, ${bandTableEmptyCell}`}
      style={[styles.empty, { height }]}
    >
      <View
        testID="empty-line"
        style={[bandTable.empty, { backgroundColor: colors.textSecondary }]}
      />
    </View>
  );
}

const CellBones = ({ hasStem, index }: { hasStem: boolean; index: number }) => (
  <View style={styles.hiddenStem}>
    {hasStem && (
      <SkeletonBone
        width={stemChipSize.side}
        height={stemChipSize.side}
        borderRadius={radii.sm}
        index={index}
      />
    )}
    <SkeletonBone {...bandTable.labelSkeleton} borderRadius={radii.xs} index={index} />
  </View>
);

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    paddingHorizontal: bandTable.paddingX,
    paddingVertical: bandTable.paddingY,
  },
  grid: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  column: { flex: 1 },
  columnLine: { borderStartWidth: borders.hairline },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  header: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: space.s4,
    rowGap: space.s2,
    paddingVertical: space.s8,
  },
  centered: { textAlign: 'center' },
  bandHeader: {
    alignItems: 'center',
    marginTop: space.s8,
    // 선은 안쪽 여백 위에 겹칩니다.
    paddingVertical: space.s8 - borders.hairline,
    borderTopWidth: borders.hairline,
    borderBottomWidth: borders.hairline,
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    paddingTop: bandTable.cell.paddingTop,
    paddingBottom: bandTable.cell.paddingBottom,
    paddingHorizontal: bandTable.cell.paddingX,
  },
  stack: { alignItems: 'center', gap: bandTable.stackGap },
  hiddenStem: { flexDirection: 'row', alignItems: 'center', gap: bandTable.stemGap },
  empty: { justifyContent: 'center' },
});
