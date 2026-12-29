import { readContract } from '../support/contract-files';

import { messagesByLanguage } from '@/core/l10n/messages';
import { bandKinds, bandTable } from '@/design/components/saju/band-table';
import { birthInfoRow } from '@/design/components/saju/birth-info-row';
import { daeunTable } from '@/design/components/saju/daeun-table';
import { LUCK_LABEL_LINES } from '@/design/components/saju/luck-label';
import { luckPillar } from '@/design/components/saju/luck-pillar';
import { manseTable } from '@/design/components/saju/manse-table';
import { ohaengBar } from '@/design/components/saju/ohaeng-bar';
import { pillarPositions } from '@/design/components/saju/pillar-position';
import { sajuPillars } from '@/design/components/saju/saju-pillars';
import { stageOrder, stageStrip } from '@/design/components/saju/stage-strip';
import { OHAENG_TEXT_SCALE_MAX, stemChipSize } from '@/design/elements/ohaeng';

interface Component {
  id: string;
  variants?: { id: string; parts?: Record<string, unknown> }[];
  parts: Record<string, unknown>;
  states: Record<string, Record<string, unknown>>;
  a11y: Record<string, unknown>;
}

const { components } = JSON.parse(readContract('docs/identity/design/components/saju.json')) as {
  components: Component[];
};

function specOf(id: string): Component {
  const spec = components.find((component) => component.id === id);
  if (!spec) throw new Error(`${id} 명세가 없습니다`);
  return spec;
}
const px = (value: number) => ({ value, unit: 'px' });
const spaceToken = (value: number) => `{space.${String(value)}}`;

test('saju-pillars: 기둥의 순서와 간격, 일간 테두리, 뼈', () => {
  const { parts, states } = specOf('saju-pillars');
  expect(parts).toMatchObject({
    columns: { order: pillarPositions, gap: spaceToken(sajuPillars.columnGap) },
    dayMaster: { border: { width: px(sajuPillars.dayMasterBorder), inset: true } },
  });
  expect(states.loading?.skeleton).toMatchObject([{ bone: 'cells', note: '머리 글자는 바로' }]);
});

test('ohaeng-bar: 막대, 범례, 뼈', () => {
  const { parts, states } = specOf('ohaeng-bar');
  expect(parts).toMatchObject({
    bar: {
      height: px(ohaengBar.height),
      segmentGap: px(ohaengBar.segmentGap),
      segmentBorder: {
        color: '{color.swatch.border}',
        width: px(ohaengBar.segmentBorder),
        placement: 'inside',
      },
    },
    legend: { columns: 5, marginTop: spaceToken(ohaengBar.legendGap) },
    swatch: { element: 'ohaeng.swatch', size: px(ohaengBar.swatchSize) },
  });
  expect(states.zero?.parts).toMatchObject({ swatch: { opacity: ohaengBar.zeroOpacity } });
  expect(states.loading?.skeleton).toMatchObject([{ bone: 'bar' }, { bone: 'legend', lines: 1 }]);
});

test('manse-table: 기준 줄과 표의 간격, 뼈의 폭', () => {
  const { parts, states } = specOf('manse-table');
  expect(parts).toMatchObject({
    basis: { marginBottom: spaceToken(manseTable.basisGap) },
    table: { bands: bandKinds },
  });
  expect(states.loading?.skeleton).toMatchObject([
    { bone: 'basis', width: manseTable.basisSkeletonWidth },
    { bone: 'table' },
  ]);
});

test('band-table: 칸 여백, 빈 칸의 선(V101), 쌓은 칩의 간격(V121)', () => {
  expect(specOf('band-table').parts).toMatchObject({
    container: {
      paddingX: spaceToken(bandTable.paddingX),
      paddingY: spaceToken(bandTable.paddingY),
    },
    columns: { order: pillarPositions },
    bands: {
      order: bandKinds,
      hiddenStems: {
        item: { tenGod: { marginStart: spaceToken(bandTable.stemGap) } },
        stack: { gap: spaceToken(bandTable.stackGap) },
      },
      shinsal: { stack: { gap: spaceToken(bandTable.stackGap) } },
    },
    cell: {
      paddingTop: spaceToken(bandTable.cell.paddingTop),
      paddingBottom: spaceToken(bandTable.cell.paddingBottom),
    },
    empty: {
      width: px(bandTable.empty.width),
      height: px(bandTable.empty.height),
      verticalAlign: 'box-center',
      box: {
        offsetTop: spaceToken(bandTable.cell.paddingTop),
        heightByBand: { hiddenStems: px(stemChipSize.side) },
      },
    },
    label: { maxLines: LUCK_LABEL_LINES },
  });
});

test('daeun-table: 카드와 기둥의 간격', () => {
  expect(specOf('daeun-table').parts).toMatchObject({
    row: {
      container: { paddingY: spaceToken(daeunTable.paddingY) },
      paddingX: spaceToken(daeunTable.paddingX),
      gap: spaceToken(daeunTable.gap),
    },
    label: { maxLines: LUCK_LABEL_LINES },
  });
});

test('luck-pillar: 변형, 기둥의 폭과 여백, 뼈', () => {
  const { variants = [], parts, states } = specOf('luck-pillar');
  expect(variants.map(({ id }) => id)).toEqual(['column', 'compact']);
  expect(parts).toMatchObject({
    container: { width: px(luckPillar.width), padding: spaceToken(luckPillar.padding) },
    twelveStage: { marginTop: '{space.2}' },
    currentTag: { marginTop: spaceToken(luckPillar.gap), maxWidth: '기둥 둘과 그 사이 간격' },
  });
  expect(luckPillar.tagMaxWidth).toBe(luckPillar.width * 2 + daeunTable.gap);
  expect(states.loading?.skeleton).toMatchObject([
    { bone: 'cells', count: 2 },
    { bone: 'tenGods', width: `${String(luckPillar.tenGodSkeletonWidth)}px` },
  ]);
});

test('birth-info-row: 줄 간격, 구분선, 알약, 뼈의 폭', () => {
  const { parts, states } = specOf('birth-info-row');
  expect(parts).toMatchObject({
    cells: { order: ['date', 'hour', 'gender'], rowGap: spaceToken(birthInfoRow.rowGap) },
    divider: {
      width: px(birthInfoRow.divider.width),
      height: px(birthInfoRow.divider.height),
      marginX: spaceToken(birthInfoRow.divider.marginX),
    },
    pill: {
      height: px(birthInfoRow.pill.height),
      paddingX: spaceToken(birthInfoRow.pill.paddingX),
      border: { width: px(birthInfoRow.pill.border) },
    },
  });
  expect(states.loading?.skeleton).toMatchObject([{ width: birthInfoRow.skeletonWidth }]);
});

test('stage-strip: 단계의 순서, 칸과 자리 표시, 한 글자 이름', () => {
  const { sajuStageMarkerHour, sajuStageMarkerDay, sajuStageMarkerMonth, sajuStageMarkerYear } =
    messagesByLanguage.ko;
  expect(specOf('stage-strip').parts).toMatchObject({
    stages: { order: stageOrder },
    track: { cellHeight: px(stageStrip.cellHeight), gap: spaceToken(stageStrip.gap) },
    marker: {
      size: px(stageStrip.marker.size),
      marginBottom: spaceToken(stageStrip.marker.marginBottom),
      sameStage: { gap: spaceToken(stageStrip.marker.gap), order: pillarPositions },
      labels: {
        hour: sajuStageMarkerHour,
        day: sajuStageMarkerDay,
        month: sajuStageMarkerMonth,
        year: sajuStageMarkerYear,
      },
    },
    names: { marginTop: spaceToken(stageStrip.nameGap) },
  });
});

test('글자가 멈추는 배율은 표마다 같습니다', () => {
  const limits = components.map(({ a11y }) => a11y.textScaleMax).filter((max) => max !== undefined);
  expect(new Set(limits)).toEqual(new Set([OHAENG_TEXT_SCALE_MAX]));
});
