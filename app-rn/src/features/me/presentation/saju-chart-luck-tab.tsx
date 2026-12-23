import { StyleSheet, View } from 'react-native';

import { type ChartColumn, chartColumns } from '../model/chart-columns';
import { daeunIndexIn } from '../model/daeun';
import { shinsalInPillar } from '../model/shinsal-cells';

import { type ChartText, dayMasterText, luckGanjiOf, uiExplanation } from './chart-text';

import type { components } from '@/core/api/gen/schema';
import { stems } from '@/core/l10n/ganji';
import { sectionHeader } from '@/design/components/frame/section-header';
import { type BandKind, bandNames, type BandValues } from '@/design/components/saju/band-table';
import {
  type DaeunPillar,
  DaeunTable,
  DaeunTableSkeleton,
  type SeunPillar,
} from '@/design/components/saju/daeun-table';
import { ManseTable, ManseTableSkeleton } from '@/design/components/saju/manse-table';
import { StageStrip, stageOrder } from '@/design/components/saju/stage-strip';

type Schemas = components['schemas'];
type Chart = Schemas['Chart'];

/** 만세력과 대운 탭(A57, V89, V90). 지금 대운과 올해 세운은 오늘의 해를 따릅니다. */
export function LuckTab({
  chart,
  text,
  thisYear,
}: {
  chart: Chart;
  text: ChartText;
  thisYear: number;
}) {
  const { daeun, seun } = chart;
  return (
    <View style={styles.sections}>
      <Manse chart={chart} text={text} />
      {(daeun.periods.length > 0 || seun.length > 0) && (
        <DaeunTable
          daeun={daeun.periods.map((period, index) => daeunPillarOf(period, index, text))}
          seun={seun.map((year, index) => seunPillarOf(year, index, text))}
          currentIndex={daeunIndexIn(daeun, thisYear) ?? undefined}
          thisYear={thisYear}
        />
      )}
    </View>
  );
}

function Manse({ chart, text }: { chart: Chart; text: ChartText }) {
  const { messages, names, explain } = text;
  const { stem } = chart.pillars.day;
  const stemName = names?.valueName('stem', stem);
  const openBand = (kind: BandKind) => {
    const body = {
      hiddenStems: messages.sajuChartJijangganDesc,
      twelveStages: messages.sajuChartUnseongDesc,
      shinsal: messages.sajuChartSinsalDesc,
    }[kind];
    const attachment = kind === 'twelveStages' ? <MyStages chart={chart} text={text} /> : undefined;
    return explain(uiExplanation(bandNames(messages)[kind], body, attachment));
  };
  return (
    <ManseTable
      basis={messages.sajuChartManseBasis({ stem: dayMasterText(messages, stem, stemName) })}
      basisGlyph={stems[stem].hanja}
      columns={{
        hour: bandValuesOf(chart, 'hour', text),
        day: bandValuesOf(chart, 'day', text),
        month: bandValuesOf(chart, 'month', text),
        year: bandValuesOf(chart, 'year', text),
      }}
      onBandPress={openBand}
    />
  );
}

const stageAt = ({ twelveStages }: Chart, branch: Schemas['Position']) =>
  twelveStages.find(({ position }) => position === branch)?.stage;

/** 한 기둥의 띠 값. 태어난 시간을 모르면 시주는 null입니다. */
function bandValuesOf(chart: Chart, column: ChartColumn, text: ChartText): BandValues | null {
  if (!chart.pillars[column]) return null;
  const positions = chartColumns[column];
  const position = positions.branch;
  const hiddenStems = chart.hiddenStems
    .filter((item) => item.position === position)
    .flatMap((item) => item.stems);
  const stage = stageAt(chart, position);
  return {
    // 개인 해석의 `index`도 계약의 이 순서입니다.
    hiddenStems: hiddenStems.map(({ stem, tenGod }, index) => ({
      ...stems[stem],
      spoken: text.stemText(stem),
      tenGod: text.label('ten_god', tenGod, { kind: 'hidden_ten_god', position, index }),
    })),
    twelveStage: stage && text.label('twelve_stage', stage, { kind: 'twelve_stage', position }),
    // 어느 칸에서 눌러도 개인 해석은 그 신살의 대표 자리로 찾습니다(D124).
    shinsal: shinsalInPillar(chart.shinsal, positions)
      .map(({ shinsal: { kind, position: home } }) =>
        text.label('shinsal', kind, { kind: 'shinsal', position: home, shinsal: kind }),
      )
      .filter((label) => label !== undefined),
  };
}

/** 12운성 설명에 붙는, 내 네 자리의 띠(V91). 태어난 시간을 모르면 시주 자리가 없습니다. */
function MyStages({ chart, text }: { chart: Chart; text: ChartText }) {
  const columns = Object.keys(chartColumns) as ChartColumn[];
  const positions = columns.flatMap((column) => {
    const stage = chart.pillars[column] && stageAt(chart, chartColumns[column].branch);
    return stage ? [[column, stage] as const] : [];
  });
  const stageNames = stageOrder.flatMap((stage) => {
    const name = text.nameOf('twelve_stage', stage);
    return name ? [[stage, name] as const] : [];
  });
  return (
    <StageStrip
      positions={Object.fromEntries(positions)}
      stageNames={Object.fromEntries(stageNames)}
    />
  );
}

function daeunPillarOf(
  period: Schemas['DaeunPeriod'],
  index: number,
  text: ChartText,
): DaeunPillar {
  const { messages } = text;
  const { pillar, startAgeKorean: age, startYear } = period;
  return {
    age,
    startYear,
    pillar: luckGanjiOf(pillar),
    labels: {
      tenGod: text.label('ten_god', period.stemTenGod, { kind: 'daeun_stem_ten_god', index }),
      branchTenGod: text.label('ten_god', period.branchTenGod, {
        kind: 'daeun_branch_ten_god',
        index,
      }),
      twelveStage: text.label('twelve_stage', period.twelveStage, {
        kind: 'daeun_twelve_stage',
        index,
      }),
    },
    spoken: {
      age: messages.daeunTableLabel({ age }),
      ganji: text.ganjiText(pillar),
      startYear: messages.luckYearLabel({ year: startYear }),
    },
  };
}

const seunPillarOf = (
  { year, pillar, tenGod }: Schemas['SeunYear'],
  index: number,
  text: ChartText,
): SeunPillar => ({
  year,
  pillar: luckGanjiOf(pillar),
  tenGod: text.label('ten_god', tenGod, { kind: 'seun_ten_god', index }),
  spoken: { year: text.messages.luckYearLabel({ year }), ganji: text.ganjiText(pillar) },
});

export const LuckTabSkeleton = () => (
  <View style={styles.sections}>
    <ManseTableSkeleton />
    <DaeunTableSkeleton />
  </View>
);

const styles = StyleSheet.create({ sections: { gap: sectionHeader.sectionGap } });
