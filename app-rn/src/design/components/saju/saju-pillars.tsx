import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import {
  EmptyOhaengCell,
  OHAENG_TEXT_SCALE_MAX,
  OhaengCell,
  ohaengCellSizes,
} from '../../elements/ohaeng';
import { ReaderGroupName } from '../../elements/reader-group';
import { SkeletonBone } from '../../elements/skeleton-bone';
import { MeTag } from '../../elements/tags';
import { AppText } from '../../text/app-text';
import { TextScaleLimit } from '../../text/text-scale';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';

import { pillarNames, type PillarPosition, pillarPositions } from './pillar-position';

import { useMessages } from '@/core/l10n/messages-context';

/** 원국표의 치수(`saju-pillars` `parts`). 라벨 줄은 라벨이 없어도 자리를 지킵니다. */
export const sajuPillars = {
  columnGap: space.s8,
  labelRowHeight: 26,
  dayMasterBorder: 2,
  meTag: { top: -8, right: -6 },
} as const;

type CellValue = Pick<ComponentProps<typeof OhaengCell>, 'element' | 'hanja' | 'reading'>;

/** 기둥 하나. 천간과 지지가 없으면(시간 모름의 시주) 점선 빈 칸입니다. */
export interface SajuPillar {
  /** 기둥 이름, 간지, 오행, 십성을 읽는 글. */
  readonly spoken: string;
  readonly stem?: CellValue;
  readonly branch?: CellValue;
  /** 천간 위의 십성. 일주는 "일간"입니다. */
  readonly stemLabel?: ReactNode;
  /** 지지 아래의 십성. */
  readonly branchLabel?: ReactNode;
}

/** 원국표(`saju-pillars`): 시, 일, 월, 연 네 기둥. 일간 칸에 테두리와 '나' 꼬리표를 답니다. */
export function SajuPillars({
  pillars,
}: {
  pillars: Readonly<Record<PillarPosition, SajuPillar>>;
}) {
  const m = useMessages();
  return (
    <View>
      <ReaderGroupName label={m.sajuPillarsTableLabel} />
      <Columns>
        {(position) => {
          const { spoken, stem, branch, stemLabel, branchLabel } = pillars[position];
          const stemCell = stem ? <OhaengCell {...stem} /> : <EmptyOhaengCell />;
          return (
            <>
              <ReaderGroupName label={spoken} />
              <Header position={position} isSpoken={false} />
              <View style={styles.label}>{stemLabel}</View>
              {position === 'day' && stem ? <DayMaster>{stemCell}</DayMaster> : stemCell}
              {branch ? <OhaengCell {...branch} /> : <EmptyOhaengCell />}
              <View style={styles.label}>{branchLabel}</View>
            </>
          );
        }}
      </Columns>
    </View>
  );
}

/** 불러오는 중. 기둥 이름은 바로 보이고 칸만 뼈입니다. `SkeletonBlock` 안에 둡니다. */
export const SajuPillarsSkeleton = () => (
  <Columns>
    {(position, index) => (
      <>
        <Header position={position} isSpoken />
        <View style={styles.label} />
        <CellBone index={index} />
        <CellBone index={index + 1} />
        <View style={styles.label} />
      </>
    )}
  </Columns>
);

const Columns = ({
  children,
}: {
  children: (position: PillarPosition, index: number) => ReactNode;
}) => (
  <TextScaleLimit max={OHAENG_TEXT_SCALE_MAX}>
    <View style={styles.columns}>
      {pillarPositions.map((position, index) => (
        <View key={position} testID={`pillar-${position}`} style={styles.column}>
          {children(position, index)}
        </View>
      ))}
    </View>
  </TextScaleLimit>
);

function Header({ position, isSpoken }: { position: PillarPosition; isSpoken: boolean }) {
  const { colors } = useTheme();
  return (
    <AppText
      {...(!isSpoken && hiddenFromReader)}
      type="captionMd"
      color={colors.textSecondary}
      style={styles.header}
    >
      {pillarNames(useMessages())[position]}
    </AppText>
  );
}

/** 일간 칸. 꼬리표는 오른쪽 위 모서리에서 왼쪽으로 늘어나고, 기둥 폭까지 한 줄입니다(V53). */
function DayMaster({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const { sajuTagMe } = useMessages();
  return (
    <View>
      {children}
      <View
        testID="day-master-border"
        pointerEvents="none"
        style={[styles.dayMaster, { borderColor: colors.actionPrimary }]}
      />
      <View {...hiddenFromReader} pointerEvents="none" style={styles.meTag}>
        <MeTag label={sajuTagMe} />
      </View>
    </View>
  );
}

const CellBone = ({ index }: { index: number }) => (
  <SkeletonBone height={ohaengCellSizes.pillar.height} borderRadius={radii.sm} index={index} />
);

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: sajuPillars.columnGap },
  column: { flex: 1, gap: space.s4 },
  header: { textAlign: 'center' },
  label: {
    minHeight: sajuPillars.labelRowHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayMaster: {
    ...StyleSheet.absoluteFill,
    borderWidth: sajuPillars.dayMasterBorder,
    borderRadius: radii.sm,
  },
  meTag: { position: 'absolute', ...sajuPillars.meTag, width: '100%', alignItems: 'flex-end' },
});
