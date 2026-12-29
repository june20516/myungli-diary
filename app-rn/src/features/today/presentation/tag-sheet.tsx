import { StyleSheet, View } from 'react-native';

import type { FeaturedTag } from './today-display';

import type { components } from '@/core/api/gen/schema';
import { isBlankText } from '@/core/api/rendered-text';
import { useMessages } from '@/core/l10n/messages-context';
import { WeighingNote } from '@/design/components/depth/weighing-note';
import { SHEET_HEADING_TOP_GAP, SheetHeading } from '@/design/components/frame/sheet-heading';
import { SheetScrollView } from '@/design/components/frame/sheet-scroll-view';
import { EvidenceHeadRow } from '@/design/components/sentence/depth-link';
import { HanjaTag } from '@/design/components/sentence/hanja-tag';
import { SentenceBlock } from '@/design/components/sentence/sentence-block';
import { TagSentenceList } from '@/design/components/today/tag-sentence-list';
import { space } from '@/design/tokens/gen/tokens';
import type { EvidenceRequest } from '@/features/depth/model/depth-content';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';
import { hasWeighingNote } from '@/features/glossary/model/weighing-shinsal';

type SlotText = components['schemas']['SlotText'];

/** 누른 대표 태그와, 그 태그를 그린 응답과 사전. */
export interface OpenedTag {
  readonly tag: FeaturedTag;
  readonly daily: components['schemas']['Daily'];
  readonly names: GlossaryNames;
}

/**
 * 사주 기운 시트(`tag-sheet`, D108, V79). 오늘 문장과 근거는 대표 태그 1순위에만 있고, 2순위는 뜻과 빈
 * 안내입니다(A113).
 */
export function TagSheet({
  opened: { tag, daily, names },
  onEvidence,
  onTagDiary,
}: {
  opened: OpenedTag;
  onEvidence: (request: EvidenceRequest) => void;
  /** 그 태그가 붙은 일기를 모아 봅니다. */
  onTagDiary: (tag: string) => void;
}) {
  const messages = useMessages();
  const termId = `tag.${tag.key}`;
  const meaning = names.meaningOf(termId);
  const isFirst = tag.rank === 0;
  const fortune = isFirst ? nonBlank(daily.fortune.tag) : null;
  const guide = isFirst ? nonBlank(daily.guide) : null;
  const head = <HanjaTag glyph={tag.glyph} label={tag.label} />;

  return (
    <SheetScrollView>
      <EvidenceHeadRow
        head={
          <SheetHeading label={tag.label}>
            <View style={styles.head}>{head}</View>
          </SheetHeading>
        }
        link={
          fortune
            ? {
                subject: tag.label,
                testID: 'tag-sheet.evidence',
                onPress: () => {
                  onEvidence({
                    origin: { slotId: fortune.slot, subject: { kind: 'daily', opened: daily } },
                    tags: [<HanjaTag key="tag" glyph={tag.glyph} label={tag.label} />],
                    sentence: fortune.text,
                  });
                },
              }
            : undefined
        }
        linkTop={SHEET_HEADING_TOP_GAP}
      />
      {meaning && !isBlankText(meaning) && (
        <>
          <View style={styles.meaning}>
            <SentenceBlock
              variant="body"
              text={meaning}
              slotId="tag-sheet.tag.meaning"
              showsTerms={false}
            />
          </View>
          {hasWeighingNote(termId) && <WeighingNote text={messages.shinsalWeighingNote} />}
        </>
      )}
      <View style={styles.sentences}>
        <TagSentenceList
          title={messages.tagSheetSentencesTitle}
          items={[
            ...(fortune
              ? [{ kindLabel: messages.tagSheetSentenceKindFortune, text: fortune.text }]
              : []),
            ...(guide ? [{ kindLabel: messages.tagSheetSentenceKindGuide, text: guide.text }] : []),
          ]}
          emptyText={messages.tagSheetSentencesEmpty}
          diaryLinkLabel={messages.tagSheetDiaryCta({ tag: tag.label })}
          onDiaryLink={() => {
            onTagDiary(tag.key);
          }}
        />
      </View>
    </SheetScrollView>
  );
}

const nonBlank = (slot: SlotText | null | undefined): SlotText | null =>
  slot && !isBlankText(slot.text) ? slot : null;

const styles = StyleSheet.create({
  head: { flexDirection: 'row' },
  meaning: { marginTop: space.s12 },
  sentences: { marginTop: space.s24 },
});
