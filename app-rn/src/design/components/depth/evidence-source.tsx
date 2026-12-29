import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../theme/theme';
import { space } from '../../tokens/gen/tokens';
import { RenderedTextView } from '../sentence/rendered-text-view';
import { SentenceBlock } from '../sentence/sentence-block';

import type { components } from '@/core/api/gen/schema';
import { isBlankText, linesOf } from '@/core/api/rendered-text';

type RenderedText = components['schemas']['RenderedText'];

/** 원전 줄의 치수(`evidenceSheet.source`). */
export const evidenceSource = { indent: space.s8, lineGap: space.s4 } as const;

/** 원전 하나를 뜻, 원문, 출처로 나눕니다. 빈 줄은 없는 것으로 봅니다. */
export function sourceLinesOf(text: RenderedText) {
  const [meaning, quote, ...rest] = linesOf(text).map(({ segments }) => segments);
  const written = (segments: RenderedText['segments'] = []) =>
    isBlankText({ segments }) ? undefined : { segments };
  // 넷째 줄부터는 출처에 이어 붙입니다.
  const cite = rest.flatMap((line, index) => (index > 0 ? [{ text: '\n' }, ...line] : line));
  return { meaning: written(meaning), quote: written(quote), cite: written(cite) };
}

/** 원전 하나(V113). 뜻 아래에 원문과 출처를 들여 씁니다. */
export function EvidenceSource({ text }: { text: RenderedText }) {
  const { colors } = useTheme();
  const { meaning, quote, cite } = sourceLinesOf(text);
  const secondary = { color: colors.textSecondary, hanjaFallback: true };
  return (
    <View style={styles.source}>
      {meaning && (
        <View testID="evidence-source.meaning">
          <SentenceBlock variant="body" text={meaning} />
        </View>
      )}
      {quote && (
        <Indented testID="evidence-source.quote">
          <RenderedTextView text={quote} type="bodyUi" {...secondary} />
        </Indented>
      )}
      {cite && (
        <Indented testID="evidence-source.cite">
          <RenderedTextView text={cite} type="captionMd" {...secondary} />
        </Indented>
      )}
    </View>
  );
}

const Indented = ({ testID, children }: { testID: string; children: ReactNode }) => (
  <View testID={testID} style={styles.indented}>
    {children}
  </View>
);

const styles = StyleSheet.create({
  source: { gap: evidenceSource.lineGap },
  indented: { paddingStart: evidenceSource.indent },
});
