import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { LUCKY_SWATCH_SIZE, OhaengSwatch } from '../../elements/ohaeng';
import { ListDivider } from '../../elements/surfaces';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { space } from '../../tokens/gen/tokens';
import { SheetHeading } from '../frame/sheet-heading';
import { SheetScrollView } from '../frame/sheet-scroll-view';
import { EvidenceHeadRow } from '../sentence/depth-link';
import { SentenceBlock } from '../sentence/sentence-block';

import type { components } from '@/core/api/gen/schema';
import type { SlotId } from '@/core/ia/ia';

type Schemas = components['schemas'];

/** 두 색 시트의 간격(`lucky-card` `colorPairSheet`). */
export const colorPairSheet = {
  titleGap: space.s8,
  introGap: space.s12,
  headGap: space.s4,
  bodyGap: space.s8,
  betweenGap: space.s16,
} as const;

/** 색 하나의 구역. */
export interface ColorPairSection {
  readonly element: Schemas['FiveElement'];
  /** 색 이름. 근거 진입점을 읽을 때도 씁니다. */
  readonly name: string;
  readonly body: Schemas['RenderedText'];
  readonly bodySlotId: SlotId;
  /** 그 색의 근거 시트를 엽니다. 없으면 진입점을 그리지 않습니다. */
  readonly onEvidence?: (() => void) | undefined;
}

/** 색이 둘인 날의 행운 색 시트 본문(`colorPairSheet`, D119, V114). */
export function ColorPairSheetBody({
  title,
  intro,
  sections,
}: {
  title: string;
  /** 추천 색이 둘이라는 한 줄. */
  intro: string;
  sections: readonly ColorPairSection[];
}) {
  const { colors } = useTheme();
  const introSlot: SlotId = 'today.lucky-color.pair.intro';
  return (
    <SheetScrollView>
      <SheetHeading>
        <AppText type="subtitle">{title}</AppText>
      </SheetHeading>
      <AppText
        testID={introSlot}
        type="captionLg"
        color={colors.textSecondary}
        style={styles.intro}
      >
        {intro}
      </AppText>
      {sections.map((section, index) => (
        <Fragment key={section.element}>
          {index > 0 && (
            <View style={styles.between}>
              <ListDivider inset={0} />
            </View>
          )}
          <Section {...section} />
        </Fragment>
      ))}
    </SheetScrollView>
  );
}

const Section = ({ element, name, body, bodySlotId, onEvidence }: ColorPairSection) => (
  <View testID={`color-pair-section-${element}`} style={styles.section}>
    <EvidenceHeadRow
      head={
        <View style={styles.head}>
          <OhaengSwatch element={element} size={LUCKY_SWATCH_SIZE} />
          <AppText type="labelLg" style={styles.name}>
            {name}
          </AppText>
        </View>
      }
      headLine={{ type: 'labelLg' }}
      link={onEvidence && { subject: name, onPress: onEvidence }}
    />
    <SentenceBlock variant="body" text={body} slotId={bodySlotId} showsTerms={false} />
  </View>
);

const styles = StyleSheet.create({
  intro: { marginTop: colorPairSheet.titleGap, marginBottom: colorPairSheet.introGap },
  between: { marginVertical: colorPairSheet.betweenGap },
  section: { gap: colorPairSheet.bodyGap },
  head: { flexDirection: 'row', alignItems: 'center', gap: colorPairSheet.headGap },
  name: { flexShrink: 1 },
});
