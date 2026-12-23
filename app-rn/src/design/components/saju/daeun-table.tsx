import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { OHAENG_TEXT_SCALE_MAX } from '../../elements/ohaeng';
import { ReaderGroupName } from '../../elements/reader-group';
import { TextScaleLimit } from '../../text/text-scale';
import { useInlineFrames } from '../../text/use-inline-frames';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';
import { ScrollHint } from '../frame/scroll-hint';
import { SectionHeader, sectionHeader } from '../frame/section-header';

import type { LuckLabel } from './luck-label';
import {
  type LabelRow,
  type LuckGanji,
  luckPillar,
  LuckPillarColumn,
  type LuckPillarColumnProps,
  LuckPillarColumnSkeleton,
} from './luck-pillar';
import { tagEdgeOf } from './tag-slot';

import { useMessages } from '@/core/l10n/messages-context';

/** 대운과 세운 줄의 치수(`daeun-table` `parts.row`). */
export const daeunTable = { paddingX: space.s12, paddingY: space.s12, gap: space.s4 } as const;

/** 10년의 대운 하나. */
export interface DaeunPillar {
  /** 시작하는 나이(한국식). */
  readonly age: number;
  readonly startYear: number;
  readonly pillar: LuckGanji;
  readonly labels: Readonly<Record<LabelRow, LuckLabel | undefined>>;
  /** 나이, 간지, 시작 연도를 읽는 글. */
  readonly spoken: { readonly age: string; readonly ganji: string; readonly startYear: string };
}

/** 한 해의 세운. 천간 십성만 있습니다. */
export interface SeunPillar {
  readonly year: number;
  readonly pillar: LuckGanji;
  readonly tenGod: LuckLabel | undefined;
  readonly spoken: { readonly year: string; readonly ganji: string };
}

/**
 * 대운과 지금 대운의 세운(`daeun-table`, V90). 줄마다 따로 가로로 넘기고, 처음에는 지금 대운과 올해가 줄 가운데에
 * 옵니다.
 */
export function DaeunTable({
  daeun,
  seun,
  currentIndex,
  thisYear,
}: {
  daeun: readonly DaeunPillar[];
  seun: readonly SeunPillar[];
  /** 지금 대운의 자리. 첫 대운 전이면 없습니다. */
  currentIndex: number | undefined;
  thisYear: number;
}) {
  const m = useMessages();
  return (
    <Sections
      daeun={
        <PillarRow
          name={m.sajuChartDaeunTitle}
          currentTag={m.daeunTagNow}
          pillars={daeun.map(({ age, startYear, pillar, labels, spoken }, index) => ({
            top: String(age),
            startYear: String(startYear),
            pillar,
            labels,
            isCurrent: index === currentIndex,
            spoken: joinSpoken(m.a11yListSeparator, [
              spoken.age,
              plainText(labels.tenGod),
              spoken.ganji,
              plainText(labels.branchTenGod),
              plainText(labels.twelveStage),
              spoken.startYear,
            ]),
          }))}
        />
      }
      seun={
        <PillarRow
          name={m.sajuChartSeunTitle}
          currentTag={m.seunTagThisYear}
          pillars={seun.map(({ year, pillar, tenGod, spoken }) => ({
            top: String(year),
            pillar,
            labels: { tenGod },
            isCurrent: year === thisYear,
            spoken: joinSpoken(m.a11yListSeparator, [spoken.year, plainText(tenGod), spoken.ganji]),
          }))}
        />
      }
    />
  );
}

/** 불러오는 중. 제목과 설명은 바로 보입니다. */
export const DaeunTableSkeleton = () => <Sections daeun={<SkeletonRow />} seun={<SkeletonRow />} />;

function Sections({ daeun, seun }: { daeun: ReactNode; seun: ReactNode }) {
  const m = useMessages();
  const { colors } = useTheme();
  const card = [styles.card, { backgroundColor: colors.bgSheet }];
  return (
    <View style={styles.sections}>
      <View style={styles.section}>
        <SectionHeader title={m.sajuChartDaeunTitle} description={m.sajuChartDaeunDesc} />
        <View style={card}>{daeun}</View>
      </View>
      <View style={styles.section}>
        <SectionHeader title={m.sajuChartSeunTitle} description={m.sajuChartSeunDesc} />
        <View style={card}>{seun}</View>
      </View>
    </View>
  );
}

type RowPillar = Omit<
  LuckPillarColumnProps,
  'currentTag' | 'tagEdge' | 'rowHeights' | 'onLabelHeight'
>;

function PillarRow({
  name,
  currentTag,
  pillars,
}: {
  name: string;
  currentTag: string;
  pillars: readonly RowPillar[];
}) {
  const { frames, box, inlineRef } = useInlineFrames();
  const { rowHeights, report } = useSharedRowHeights(pillars);
  const viewport = frames.row?.width;
  const current = pillars.findIndex(({ isCurrent }) => isCurrent);
  return (
    <View {...box}>
      <View ref={inlineRef('row')} style={styles.measured} />
      {/* 처음 위치를 정하려면 줄의 폭을 알아야 합니다. */}
      {viewport !== undefined && (
        <ScrollHint
          testID="luck-row"
          initialOffset={initialOffset({ current, count: pillars.length, viewport })}
        >
          <View role="list" style={styles.row}>
            <ReaderGroupName label={name} />
            {pillars.map((pillar, index) => (
              <LuckPillarColumn
                key={pillar.top}
                {...pillar}
                currentTag={currentTag}
                tagEdge={tagEdgeOf(index, pillars.length)}
                rowHeights={rowHeights}
                onLabelHeight={(row, height) => {
                  report(row, index, height);
                }}
              />
            ))}
          </View>
        </ScrollHint>
      )}
    </View>
  );
}

const STEP = luckPillar.width + daeunTable.gap;

/** 지금 기둥이 줄 가운데에 오는 위치. 넘길 수 있는 범위 안이고, 지금 기둥이 없으면 처음입니다. */
export function initialOffset({
  current,
  count,
  viewport,
}: {
  current: number;
  count: number;
  viewport: number;
}): number {
  if (current < 0) return 0;
  const content = daeunTable.paddingX * 2 + count * STEP - daeunTable.gap;
  const center = daeunTable.paddingX + current * STEP + luckPillar.width / 2;
  return Math.max(0, Math.min(center - viewport / 2, content - viewport));
}

/** 라벨 줄마다 가장 높은 라벨에 맞춰, 간지 칸이 가로로 나란하게 합니다. 라벨이 하나도 없는 줄은 빠집니다. */
function useSharedRowHeights(pillars: readonly RowPillar[]) {
  const [measured, setMeasured] = useState<Partial<Record<LabelRow, Record<number, number>>>>({});
  const rows = labelRows.filter((row) => pillars.some(({ labels }) => labels[row]));
  const rowHeights: Partial<Record<LabelRow, number>> = Object.fromEntries(
    rows.map((row) => [row, Math.max(0, ...Object.values(measured[row] ?? {}))]),
  );
  const report = (row: LabelRow, index: number, height: number) => {
    setMeasured((last) =>
      last[row]?.[index] === height ? last : { ...last, [row]: { ...last[row], [index]: height } },
    );
  };
  return { rowHeights, report };
}

const labelRows: readonly LabelRow[] = ['tenGod', 'branchTenGod', 'twelveStage'];

/** 누를 수 있는 라벨은 칩이 따로 읽습니다. */
const plainText = (label: LuckLabel | undefined) => (label?.onPress ? undefined : label?.text);

const joinSpoken = (separator: string, parts: readonly (string | undefined)[]) =>
  parts.filter(Boolean).join(separator);

/** 보이는 폭에 들어가는 만큼의 기둥 뼈. */
function SkeletonRow() {
  const { frames, box, inlineRef } = useInlineFrames();
  const inner = (frames.row?.width ?? 0) - daeunTable.paddingX * 2;
  const count = Math.max(1, Math.floor((inner + daeunTable.gap) / STEP));
  return (
    <TextScaleLimit max={OHAENG_TEXT_SCALE_MAX}>
      <View {...box} style={styles.row}>
        <View ref={inlineRef('row')} style={styles.measured} />
        {Array.from({ length: count }, (_, index) => (
          <LuckPillarColumnSkeleton key={index} index={index * 3} />
        ))}
      </View>
    </TextScaleLimit>
  );
}

const styles = StyleSheet.create({
  sections: { gap: sectionHeader.sectionGap },
  section: { gap: sectionHeader.contentGap },
  card: { borderRadius: radii.lg, paddingVertical: daeunTable.paddingY },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: daeunTable.gap,
    paddingHorizontal: daeunTable.paddingX,
  },
  measured: StyleSheet.absoluteFill,
});
