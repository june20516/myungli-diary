import { StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { OHAENG_TEXT_SCALE_MAX } from '../../elements/ohaeng';
import { SkeletonBone } from '../../elements/skeleton-bone';
import { AppText } from '../../text/app-text';
import { useLineMetrics } from '../../text/line-metrics';
import { TextScaleLimit } from '../../text/text-scale';
import { useInlineFrames } from '../../text/use-inline-frames';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';

import { pillarNames, type PillarPosition, pillarPositions } from './pillar-position';

import type { components } from '@/core/api/gen/schema';
import type { Messages } from '@/core/l10n/messages';
import { useMessages } from '@/core/l10n/messages-context';

export type TwelveStage = components['schemas']['TwelveStage'];

/** 띠의 치수(`stage-strip` `parts`). */
export const stageStrip = {
  cellHeight: 6,
  gap: space.s2,
  marker: { size: 18, gap: space.s2, marginBottom: space.s4 },
  nameGap: space.s4,
} as const;

/** 장생에서 양까지 열두 단계의 순서. */
export const stageOrder: readonly TwelveStage[] = [
  'jangsaeng',
  'mokyok',
  'gwandae',
  'geonrok',
  'jewang',
  'soe',
  'byeong',
  'sa',
  'myo',
  'jeol',
  'tae',
  'yang',
];

/** 이름이 제 폭대로 놓이게 넉넉히 준 폭. */
const ROOM = 1000;

interface StageStripProps {
  /** 기둥마다의 12운성. 태어난 시간을 모르면 시주가 없습니다. */
  positions: Partial<Record<PillarPosition, TwelveStage>>;
  stageNames: Partial<Record<TwelveStage, string>>;
}

/** 12운성 띠(`stage-strip`, V91): 열두 단계를 한 줄로 놓고 내 네 자리를 표시합니다. */
export function StageStrip(props: StageStripProps) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={spokenStages(useMessages(), props)}
    >
      <TextScaleLimit max={OHAENG_TEXT_SCALE_MAX}>
        <Strip {...props} />
      </TextScaleLimit>
    </View>
  );
}

function Strip({ positions, stageNames }: StageStripProps) {
  const { colors } = useTheme();
  const { frames, box, inlineRef } = useInlineFrames();
  const { height: nameHeight } = useLineMetrics({ type: 'captionSm' });
  const track = frames.track?.width ?? 0;
  const cellWidth = (track + stageStrip.gap) / stageOrder.length - stageStrip.gap;
  /** 칸 가운데에 놓되, 넓으면 이웃 칸 위로 넘치고 트랙 끝은 넘지 않습니다. */
  const leftOf = (index: number, width: number) => {
    const center = index * (cellWidth + stageStrip.gap) + cellWidth / 2;
    return Math.max(0, Math.min(center - width / 2, track - width));
  };
  return (
    <View {...hiddenFromReader} {...box}>
      <View style={styles.markerRow}>
        {stageOrder.map((stage, index) => {
          const mine = positionsAt(positions, stage);
          return (
            mine.length > 0 && (
              <View
                key={stage}
                testID={`stage-markers-${stage}`}
                style={[styles.markers, { left: leftOf(index, markersWidth(mine.length)) }]}
              >
                {mine.map((position) => (
                  <Marker key={position} position={position} />
                ))}
              </View>
            )
          );
        })}
      </View>
      <View ref={inlineRef('track')} style={styles.track}>
        {stageOrder.map((stage) => {
          const isMine = positionsAt(positions, stage).length > 0;
          return (
            <View
              key={stage}
              testID={`stage-cell-${stage}`}
              style={[
                styles.cell,
                { backgroundColor: isMine ? colors.actionPrimary : colors.line },
              ]}
            />
          );
        })}
      </View>
      <View style={[styles.names, { height: nameHeight }]}>
        {stageOrder.map((stage, index) => {
          const isMine = positionsAt(positions, stage).length > 0;
          const width = frames[stage]?.width;
          // 칸에 들지 않는 이름은 내 자리만 보입니다.
          const isShown = width !== undefined && (isMine || width <= cellWidth);
          return (
            <View
              key={stage}
              testID={`stage-name-${stage}`}
              style={[styles.name, { left: leftOf(index, width ?? 0), opacity: isShown ? 1 : 0 }]}
            >
              <View ref={inlineRef(stage)}>
                <AppText
                  type="captionSm"
                  color={isMine ? colors.textPrimary : colors.textSecondary}
                  {...(isMine && { weight: '600' })}
                >
                  {stageNames[stage] ?? ''}
                </AppText>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** 자리 표시 원. 기둥의 한 글자 이름은 기기 글자 설정을 따르지 않습니다. */
function Marker({ position }: { position: PillarPosition }) {
  const { colors } = useTheme();
  return (
    <View
      testID={`stage-marker-${position}`}
      style={[styles.marker, { backgroundColor: colors.actionPrimary }]}
    >
      <AppText
        type="captionSm"
        lineRatio={1}
        weight="700"
        color={colors.actionOnPrimary}
        scalesWithText={false}
      >
        {markerNames(useMessages())[position]}
      </AppText>
    </View>
  );
}

const markerNames = (m: Messages): Record<PillarPosition, string> => ({
  hour: m.sajuStageMarkerHour,
  day: m.sajuStageMarkerDay,
  month: m.sajuStageMarkerMonth,
  year: m.sajuStageMarkerYear,
});

const markersWidth = (count: number) =>
  count * (stageStrip.marker.size + stageStrip.marker.gap) - stageStrip.marker.gap;

const positionsAt = (positions: StageStripProps['positions'], stage: TwelveStage) =>
  pillarPositions.filter((position) => positions[position] === stage);

/** 내 자리가 있는 단계만 띠의 순서로 읽습니다("장생, 월주 / 목욕, 연주"). */
function spokenStages(m: Messages, { positions, stageNames }: StageStripProps): string {
  return stageOrder
    .map((stage) => ({ stage, mine: positionsAt(positions, stage) }))
    .filter(({ mine }) => mine.length > 0)
    .map(({ stage, mine }) =>
      [stageNames[stage] ?? stage, ...mine.map((position) => pillarNames(m)[position])].join(
        m.a11yListSeparator,
      ),
    )
    .join(' / ');
}

export const StageStripSkeleton = ({ index = 0 }: { index?: number }) => (
  <SkeletonBone height={stageStrip.cellHeight} borderRadius={radii.full} index={index} />
);

const styles = StyleSheet.create({
  markerRow: { height: stageStrip.marker.size, marginBottom: stageStrip.marker.marginBottom },
  markers: { position: 'absolute', flexDirection: 'row', gap: stageStrip.marker.gap },
  marker: {
    width: stageStrip.marker.size,
    height: stageStrip.marker.size,
    borderRadius: stageStrip.marker.size / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: { flexDirection: 'row', gap: stageStrip.gap },
  cell: { flex: 1, height: stageStrip.cellHeight, borderRadius: radii.full },
  names: { marginTop: stageStrip.nameGap },
  name: { position: 'absolute', width: ROOM, alignItems: 'flex-start' },
});
