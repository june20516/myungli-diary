import { StyleSheet, View } from 'react-native';

import type { ChartText } from './chart-text';
import { NatalOhaeng, NatalPillars } from './natal-chart';

import type { components } from '@/core/api/gen/schema';
import { isBlankText } from '@/core/api/rendered-text';
import { useMessages } from '@/core/l10n/messages-context';
import { SectionCard } from '@/design/components/frame/page-layouts';
import { CardSection } from '@/design/components/frame/section';
import { sectionHeader, SectionHeader } from '@/design/components/frame/section-header';
import { SajuPillarsSkeleton } from '@/design/components/saju/saju-pillars';
import { LockedSentence, SentenceBlock } from '@/design/components/sentence/sentence-block';
import { hiddenFromReader } from '@/design/elements/hidden-from-reader';
import type { EvidenceRequest } from '@/features/depth/model/depth-content';

type Chart = components['schemas']['Chart'];

interface NatalTabProps {
  chart: Chart;
  text: ChartText;
  openEvidence: (request: EvidenceRequest) => unknown;
}

/** 원국 탭: 원국표, 오행 분포, 용신 판정 근거(A57, V88). */
export function NatalTab(props: NatalTabProps) {
  const { chart, text } = props;
  const { messages } = text;
  return (
    <View style={styles.sections}>
      <CardSection
        title={messages.sajuChartPillarsTitle}
        description={messages.sajuChartPillarsDesc}
        titleSlotId="saju-chart.pillars.title"
      >
        <NatalPillars chart={chart} text={text} />
      </CardSection>
      <CardSection
        title={messages.sajuChartOhaengTitle}
        description={messages.sajuChartOhaengDesc}
        titleSlotId="saju-chart.ohaeng.title"
      >
        <NatalOhaeng chart={chart} text={text} />
      </CardSection>
      <YongsinBasis {...props} />
    </View>
  );
}

/** 용신 판정 근거(D60, D106). 잠겼으면 근거 시트로 이어지고, 열렸는데 문장이 없으면 섹션이 없습니다. */
function YongsinBasis({ chart, text: { messages, explain }, openEvidence }: NatalTabProps) {
  const { basis, basisPreview } = chart.yongsin;
  const isLocked = chart.evidenceAccess !== 'unlocked';
  if (!isLocked && (!basis || isBlankText(basis.text))) return null;
  return (
    <View style={styles.section}>
      {/* 잠긴 문장이 제목까지 읽으므로 두 번 읽지 않습니다. */}
      <View collapsable={false} {...(isLocked && hiddenFromReader)}>
        <SectionHeader
          title={messages.sajuChartYongsinTitle}
          titleSlotId="saju-chart.yongsin.title"
        />
      </View>
      <SectionCard>
        {!isLocked && basis ? (
          <SentenceBlock
            variant="body"
            text={basis.text}
            slotId="saju-chart.yongsin.basis"
            isUnlocked
            // 이 문장이 곧 판정 근거라 용어에서 다시 근거로 잇지 않습니다(A129).
            onTerm={(termId) => explain({ kind: 'term', termId })}
          />
        ) : (
          <LockedSentence
            slotId="saju-chart.yongsin.basis"
            {...(basisPreview && { lead: basisPreview })}
            onOpen={() => {
              openEvidence({
                origin: {
                  slotId: 'saju-chart.yongsin.basis',
                  subject: { kind: 'chart', opened: chart },
                },
              });
            }}
          />
        )}
      </SectionCard>
    </View>
  );
}

export function NatalTabSkeleton() {
  const messages = useMessages();
  return (
    <CardSection title={messages.sajuChartPillarsTitle} description={messages.sajuChartPillarsDesc}>
      <SajuPillarsSkeleton />
    </CardSection>
  );
}

const styles = StyleSheet.create({
  sections: { gap: sectionHeader.sectionGap },
  section: { gap: sectionHeader.contentGap },
});
