import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { FeaturedTag, Sentence, TodayDisplay } from './today-display';

import type { components } from '@/core/api/gen/schema';
import type { SlotId } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';
import { DayKindTag, HanjaTag } from '@/design/components/sentence/hanja-tag';
import { SentenceBlock } from '@/design/components/sentence/sentence-block';
import { ListDivider } from '@/design/elements/surfaces';
import { space } from '@/design/tokens/gen/tokens';
import type { EvidenceRequest, ExplainContent } from '@/features/depth/model/depth-content';

/** 총운 카드. 날의 성격과 십성 묶음, 첫 문장, 그 아래 대표 태그 1순위의 보조 문장입니다(D108). */
export function FortuneCard({
  display,
  daily,
  onExplain,
  onEvidence,
  onFeatured,
}: {
  display: Pick<TodayDisplay, 'dayKind' | 'tenGodGroup' | 'head' | 'body'>;
  daily: components['schemas']['Daily'];
  onExplain: (content: ExplainContent) => Promise<unknown>;
  onEvidence: (request: EvidenceRequest) => Promise<unknown>;
  onFeatured: (tag: FeaturedTag) => Promise<unknown>;
}) {
  const { todayFortuneTitle } = useMessages();
  const { dayKind, tenGodGroup, head, body } = display;

  /** 문장 안의 용어와 근거는 이 응답의 그 문장에서 찾습니다. */
  const depthOf = ({ text, slot }: Sentence, subject: string, tags: readonly ReactNode[]) => {
    const origin = { slotId: slot, subject: { kind: 'daily', opened: daily } } as const;
    return {
      onTerm: (termId: string) => onExplain({ kind: 'term', termId, origin }),
      evidence: {
        subject,
        onPress: () => void onEvidence({ origin, tags, sentence: text }),
      },
    };
  };

  return (
    <>
      <View style={styles.tags}>
        <SlotTag slotId="today.character.label">
          <DayKindTag
            {...dayKind}
            variant="emphasis"
            onPress={() =>
              onExplain({
                kind: 'term',
                termId: `day_kind.${dayKind.kind}`,
                head: <DayKindTag {...dayKind} variant="emphasis" />,
              })
            }
          />
        </SlotTag>
        {tenGodGroup && (
          <SlotTag slotId="today.ten-god.label">
            <HanjaTag
              glyph={tenGodGroup.glyph}
              label={tenGodGroup.label}
              onPress={() =>
                onExplain({
                  kind: 'term',
                  termId: tenGodGroup.termId,
                  head: <HanjaTag glyph={tenGodGroup.glyph} label={tenGodGroup.label} />,
                })
              }
            />
          </SlotTag>
        )}
      </View>
      {head && (
        <View style={styles.head}>
          <SentenceBlock
            variant="card"
            text={head.text}
            slotId="today.fortune.head"
            {...depthOf(head, todayFortuneTitle, [
              <DayKindTag key="day-kind" {...dayKind} />,
              ...(tenGodGroup
                ? [<HanjaTag key="group" glyph={tenGodGroup.glyph} label={tenGodGroup.label} />]
                : []),
            ])}
          />
        </View>
      )}
      {body && (
        <View testID="today.fortune.support" style={styles.support}>
          <ListDivider inset={0} />
          {body.tag && (
            <View style={styles.supportTag}>
              <FeaturedTagButton tag={body.tag} onPress={onFeatured} />
            </View>
          )}
          <View style={body.tag ? styles.underTag : styles.underDivider}>
            <SentenceBlock
              variant="body"
              text={body.text}
              slotId="today.fortune.body"
              {...depthOf(
                body,
                body.tag?.label ?? todayFortuneTitle,
                body.tag
                  ? [<HanjaTag key="tag" glyph={body.tag.glyph} label={body.tag.label} />]
                  : [],
              )}
            />
          </View>
        </View>
      )}
    </>
  );
}

/** 대표 태그. 누르면 사주 기운 시트가 열리고, 열린 동안 테두리가 남습니다(V129). */
export const FeaturedTagButton = ({
  tag,
  onPress,
}: {
  tag: FeaturedTag;
  onPress: (tag: FeaturedTag) => Promise<unknown>;
}) => <HanjaTag glyph={tag.glyph} label={tag.label} onPress={() => onPress(tag)} />;

const SlotTag = ({ slotId, children }: { slotId: SlotId; children: ReactNode }) => (
  <View testID={slotId} style={styles.slotTag}>
    {children}
  </View>
);

const styles = StyleSheet.create({
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s8 },
  slotTag: { flexShrink: 1 },
  head: { marginTop: space.s12 },
  support: { marginTop: space.s16 },
  supportTag: { flexDirection: 'row', marginTop: space.s16 },
  underTag: { marginTop: space.s8 },
  underDivider: { marginTop: space.s16 },
});
