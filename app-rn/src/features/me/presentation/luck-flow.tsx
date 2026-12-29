import { StyleSheet } from 'react-native';

import { daeunIndexIn } from '../model/daeun';

import { type ChartText, luckGanjiOf, uiExplanation } from './chart-text';

import type { components } from '@/core/api/gen/schema';
import type { Messages } from '@/core/l10n/messages';
import { SectionCard } from '@/design/components/frame/page-layouts';
import type { LuckLabel } from '@/design/components/saju/luck-label';
import { LuckPillarCompact } from '@/design/components/saju/luck-pillar';
import { space } from '@/design/tokens/gen/tokens';

type Schemas = components['schemas'];

/** 대운 하나의 햇수. */
const DAEUN_YEARS = 10;

/** 지금 대운과 올해 세운. 첫 대운 전이거나 올해 세운이 없으면 그 줄이 빠지고, 둘 다 없으면 카드도 없습니다. */
export function LuckFlow({
  chart: { daeun, seun },
  thisYear,
  text,
}: {
  chart: Schemas['Chart'];
  thisYear: number;
  text: ChartText;
}) {
  const { messages } = text;
  const daeunIndex = daeunIndexIn(daeun, thisYear);
  const nowDaeun = daeunIndex === null ? undefined : daeun.periods[daeunIndex];
  const seunIndex = seun.findIndex(({ year }) => year === thisYear);
  const nowSeun = seun[seunIndex];
  if (!nowDaeun && !nowSeun) return null;

  const row = (
    { pillar }: { pillar: Schemas['Pillar'] },
    { tag, title, body, period }: { tag: string; title: string; body: string; period: string },
    tenGods: readonly (LuckLabel | undefined)[],
  ) => (
    <LuckPillarCompact
      pillar={luckGanjiOf(pillar)}
      tag={tag}
      kind={{ text: title, onPress: () => text.explain(uiExplanation(title, body)) }}
      period={period}
      tenGods={tenGods.filter((label) => label !== undefined)}
      // 누를 수 있는 칩은 따로 읽으므로 넣지 않습니다.
      spoken={text.join([tag, period, text.ganjiText(pillar)])}
    />
  );
  return (
    <SectionCard style={styles.rows}>
      {nowDaeun &&
        daeunIndex !== null &&
        row(
          nowDaeun,
          {
            tag: messages.daeunTagNow,
            title: messages.sajuChartDaeunTitle,
            body: messages.sajuChartDaeunDesc,
            period: daeunPeriod(messages, nowDaeun),
          },
          [
            text.label('ten_god', nowDaeun.stemTenGod, {
              kind: 'daeun_stem_ten_god',
              index: daeunIndex,
            }),
            text.label('ten_god', nowDaeun.branchTenGod, {
              kind: 'daeun_branch_ten_god',
              index: daeunIndex,
            }),
          ],
        )}
      {nowSeun &&
        row(
          nowSeun,
          {
            tag: messages.seunTagThisYear,
            title: messages.sajuChartSeunTitle,
            body: messages.sajuChartSeunDesc,
            period: seunPeriod(messages, thisYear, daeun.periods[0]),
          },
          [text.label('ten_god', nowSeun.tenGod, { kind: 'seun_ten_god', index: seunIndex })],
        )}
    </SectionCard>
  );
}

/** 한국식 나이와 연도의 범위: `34~43세 2023~2032년`. */
function daeunPeriod(
  messages: Messages,
  { startAgeKorean, startYear }: Schemas['DaeunPeriod'],
): string {
  const ages = messages.luckDaeunAgeRange({
    startAge: startAgeKorean,
    endAge: startAgeKorean + DAEUN_YEARS - 1,
  });
  const years = messages.luckDaeunYearRange({ startYear, endYear: startYear + DAEUN_YEARS - 1 });
  return `${ages} ${years}`;
}

/** 연도와 그해의 한국식 나이. 세운에는 나이가 없어 첫 대운의 나이와 연도에서 셉니다. 대운이 없으면 연도만입니다. */
function seunPeriod(
  messages: Messages,
  year: number,
  firstDaeun: Schemas['DaeunPeriod'] | undefined,
): string {
  const yearText = messages.luckSeunYear({ year });
  if (!firstDaeun) return yearText;
  const age = firstDaeun.startAgeKorean + year - firstDaeun.startYear;
  return `${yearText} ${messages.luckSeunAge({ age })}`;
}

const styles = StyleSheet.create({ rows: { gap: space.s16 } });
