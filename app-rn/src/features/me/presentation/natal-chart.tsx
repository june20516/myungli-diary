import { type ChartColumn, chartColumns } from '../model/chart-columns';

import type { ChartText } from './chart-text';

import type { components } from '@/core/api/gen/schema';
import { branches, branchReading, stemReading, stems } from '@/core/l10n/ganji';
import type { LuckLabel } from '@/design/components/saju/luck-label';
import { OhaengBar, type OhaengShare } from '@/design/components/saju/ohaeng-bar';
import { ohaengOrder } from '@/design/components/saju/ohaeng-bar';
import { pillarNames } from '@/design/components/saju/pillar-position';
import { type SajuPillar, SajuPillars } from '@/design/components/saju/saju-pillars';
import { TermToken } from '@/design/components/sentence/term-token';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';

type Schemas = components['schemas'];
type Chart = Schemas['Chart'];

/** "일간"의 용어 id. 천간의 풀이가 아니라 일간이 무엇인지를 풀이합니다(F-019). */
const DAY_MASTER_TERM = 'role.day_master';

/** 원국표. 칸의 십성을 누르면 풀이 시트가 열립니다. */
export const NatalPillars = ({ chart, text }: { chart: Chart; text: ChartText }) => (
  <SajuPillars
    pillars={{
      hour: pillarOf(chart, 'hour', text),
      day: pillarOf(chart, 'day', text),
      month: pillarOf(chart, 'month', text),
      year: pillarOf(chart, 'year', text),
    }}
  />
);

function pillarOf(chart: Chart, column: ChartColumn, text: ChartText): SajuPillar {
  const { messages } = text;
  const name = pillarNames(messages)[column];
  const pillar = chart.pillars[column];
  if (!pillar) return { spoken: name };

  const { stem, branch } = pillar;
  const positions = chartColumns[column];
  const godAt = (position: Schemas['Position']) =>
    chart.tenGods.find((item) => item.position === position)?.tenGod;
  const godLabel = (position: Schemas['Position']) => {
    const god = godAt(position);
    return god && text.label('ten_god', god, { kind: 'ten_god', position });
  };
  const stemLabel = column === 'day' ? dayMasterLabel(text) : godLabel(positions.stem);
  const branchLabel = godLabel(positions.branch);
  return {
    spoken: text.join([
      name,
      text.stemText(stem),
      text.elementName(stems[stem].element),
      stemLabel?.text,
      text.branchText(branch),
      text.elementName(branches[branch].element),
      branchLabel?.text,
    ]),
    stem: { ...stems[stem], reading: stemReading(messages, stem) },
    branch: { ...branches[branch], reading: branchReading(messages, branch) },
    stemLabel: stemLabel && <CellLabel {...stemLabel} />,
    branchLabel: branchLabel && <CellLabel {...branchLabel} />,
  };
}

function dayMasterLabel({ messages, names, explainCell }: ChartText): LuckLabel {
  const label = messages.sajuPillarDayMaster;
  if (!names?.nameOf(DAY_MASTER_TERM)) return { text: label };
  return {
    text: label,
    onPress: () => explainCell(DAY_MASTER_TERM, { kind: 'day_master', position: 'day_stem' }),
  };
}

function CellLabel({ text, onPress }: LuckLabel) {
  const { colors } = useTheme();
  if (onPress) return <TermToken label={text} onPress={onPress} />;
  return (
    <AppText type="captionMd" color={colors.textSecondary} style={{ textAlign: 'center' }}>
      {text}
    </AppText>
  );
}

/** 오행 분포. 값은 소수 한 자리입니다(A57). */
export function NatalOhaeng({ chart, text }: { chart: Chart; text: ChartText }) {
  const shareOf = (element: Schemas['FiveElement']): OhaengShare => {
    const value = chart.elementWeights.find((item) => item.element === element)?.weight ?? 0;
    return { name: text.elementName(element) ?? '', value, count: value.toFixed(1) };
  };
  const shares = {
    wood: shareOf('wood'),
    fire: shareOf('fire'),
    earth: shareOf('earth'),
    metal: shareOf('metal'),
    water: shareOf('water'),
  };
  const spoken = ohaengOrder.map((element) => {
    const { name, count } = shares[element];
    return text.messages.ohaengBarItem({ element: name, weight: count });
  });
  return <OhaengBar shares={shares} spoken={text.join(spoken)} />;
}
