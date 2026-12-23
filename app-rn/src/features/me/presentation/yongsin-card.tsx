import { StyleSheet, View } from 'react-native';

import type { ChartText } from './chart-text';

import type { components } from '@/core/api/gen/schema';
import { isBlankText } from '@/core/api/rendered-text';
import { SectionCard } from '@/design/components/frame/page-layouts';
import { sectionHeader } from '@/design/components/frame/section-header';
import { SentenceBlock } from '@/design/components/sentence/sentence-block';
import { TermToken } from '@/design/components/sentence/term-token';
import { LuckyCardRow } from '@/design/components/today/lucky-card';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

type Schemas = components['schemas'];

/** 문장이 없거나 비었으면 그 자리를 그리지 않습니다. */
export const writtenTextOf = (
  sentence: Schemas['SlotText'] | undefined,
): Schemas['RenderedText'] | undefined =>
  sentence && !isBlankText(sentence.text) ? sentence.text : undefined;

/** 나를 돕는 기운: 용신의 이름, 행운 색, 설명 문장. 보일 것이 없으면 카드도 없습니다. */
export function YongsinCard({
  chart: {
    yongsin: { yongsin: element },
    yongsinSummary,
  },
  text: { messages, names, explain },
}: {
  chart: Schemas['Chart'];
  text: ChartText;
}) {
  const { colors } = useTheme();
  const termId = `element.${element}`;
  const role = names?.valueName('role', 'yongsin');
  const elementName = names?.valueName('element', element);
  const color = names?.valueName('color', element);
  const colorMeaning = names?.meaningOf(termId);
  const summary = writtenTextOf(yongsinSummary);
  const hasName = Boolean(role && elementName);
  if (!hasName && !(color && colorMeaning) && !summary) return null;
  return (
    <SectionCard style={styles.card}>
      {role && elementName && (
        <View style={styles.name}>
          <AppText type="bodyUi" color={colors.textSecondary}>
            {role}
          </AppText>
          <TermToken
            variant="inline"
            type="bodyUi"
            label={elementName}
            onPress={() => explain({ kind: 'term', termId })}
          />
        </View>
      )}
      {color && colorMeaning && (
        <LuckyCardRow
          items={[{ variant: 'color', name: messages.todayLuckyColorName, value: color, element }]}
          onOpen={({ name }) => explain({ kind: 'sentence', title: name, body: colorMeaning })}
        />
      )}
      {summary && (
        <SentenceBlock
          variant="body"
          text={summary}
          slotId="my-saju.yongsin.body"
          onTerm={(id) => explain({ kind: 'term', termId: id })}
        />
      )}
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: sectionHeader.contentGap },
  name: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.s8 },
});
