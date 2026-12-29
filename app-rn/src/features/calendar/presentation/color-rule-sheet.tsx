import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { SCORE_ITEM_CATEGORY, scoreRules } from '../model/score-rules';

import { useMessages } from '@/core/l10n/messages-context';
import { RuleScoreRow } from '@/design/components/calendar/score-row';
import { SheetHeading } from '@/design/components/frame/sheet-heading';
import { SheetScrollView } from '@/design/components/frame/sheet-scroll-view';
import { scoreItemGlyphs } from '@/design/components/sentence/hanja-glyphs';
import { SentenceBlock } from '@/design/components/sentence/sentence-block';
import { hiddenFromReader } from '@/design/elements/hidden-from-reader';
import { ListDivider } from '@/design/elements/surfaces';
import { AppText } from '@/design/text/app-text';
import { space } from '@/design/tokens/gen/tokens';
import type { ReportDictionaryGaps } from '@/features/glossary/application/dictionary-gaps';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

const termIdOf = (id: string) => `${SCORE_ITEM_CATEGORY}.${id}`;

/** 색 규칙 시트(`color-rule-sheet`, V87): 길흉을 정하는 방법과 점수 항목의 표(A116). */
export function ColorRuleSheet({
  names,
  onDictionaryGaps,
}: {
  /** 사전을 받기 전이면 undefined입니다. 표의 자리만 비워 둡니다. */
  names: GlossaryNames | undefined;
  /** 이름이나 한자를 몰라 그리지 못한 항목을 보고합니다(A112). */
  onDictionaryGaps: ReportDictionaryGaps;
}) {
  const messages = useMessages();
  const rows = scoreRules.map(({ id, score }) => ({
    ...{ id, score },
    name: names?.valueName(SCORE_ITEM_CATEGORY, id),
    glyph: scoreItemGlyphs.get(id),
  }));
  useEffect(() => {
    if (!names) return;
    onDictionaryGaps(
      scoreRules
        .filter(({ id }) => !names.valueName(SCORE_ITEM_CATEGORY, id) || !scoreItemGlyphs.has(id))
        .map(({ id }) => termIdOf(id)),
    );
  }, [names, onDictionaryGaps]);

  return (
    <SheetScrollView>
      <SheetHeading>
        <AppText type="subtitle">{messages.colorRuleSheetSheetTitle}</AppText>
      </SheetHeading>
      <View style={styles.body}>
        <SentenceBlock
          variant="body"
          text={{ segments: [{ text: messages.colorRuleSheetRuleBody }] }}
          slotId="color-rule-sheet.rule.body"
        />
      </View>
      {names ? (
        <Table
          rows={rows.flatMap(({ name, glyph, ...row }) =>
            name && glyph ? [{ ...row, name, glyph }] : [],
          )}
        />
      ) : (
        <View {...hiddenFromReader} testID="color-rule-sheet.waiting" style={styles.waiting}>
          <Table rows={scoreRules.map((row) => ({ ...row, name: '合', glyph: '合' }))} />
        </View>
      )}
    </SheetScrollView>
  );
}

const Table = ({
  rows,
}: {
  rows: readonly { id: string; name: string; glyph: string; score: number }[];
}) =>
  rows.length > 0 && (
    <View style={styles.table}>
      {rows.map(({ id, ...row }, index) => (
        <View key={id}>
          {index > 0 && <ListDivider />}
          <RuleScoreRow {...row} />
        </View>
      ))}
    </View>
  );

const styles = StyleSheet.create({
  body: { marginTop: space.s12 },
  table: { marginTop: space.s24 },
  waiting: { opacity: 0 },
});
