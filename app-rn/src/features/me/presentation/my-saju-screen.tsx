import { useRef } from 'react';
import { ScrollView, type ScrollViewInstance, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isChartTimeUnknown } from '../application/chart-query';

import { createChartText, type Explain } from './chart-text';
import { LuckFlow } from './luck-flow';
import { MySajuSkeleton } from './my-saju-skeleton';
import { NatalOhaeng, NatalPillars } from './natal-chart';
import { type RecordProps, RecordSection } from './record-section';
import { writtenTextOf, YongsinCard } from './yongsin-card';

import type { components } from '@/core/api/gen/schema';
import { noticeTextOf } from '@/core/api/rendered-text';
import { useMessages } from '@/core/l10n/messages-context';
import type { SajuView } from '@/core/query/saju-queries';
import { NoticeBanner } from '@/design/components/feedback/notice-banner';
import { type AsyncState, ScreenState } from '@/design/components/feedback/screen-state';
import { AppBar } from '@/design/components/frame/app-bar';
import { SectionCard } from '@/design/components/frame/page-layouts';
import { CardSection, Section } from '@/design/components/frame/section';
import { sectionHeader, SectionLink } from '@/design/components/frame/section-header';
import { SentenceBlock } from '@/design/components/sentence/sentence-block';
import { useStickToEnd } from '@/design/interaction/use-stick-to-end';
import { space } from '@/design/tokens/gen/tokens';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

type Chart = components['schemas']['Chart'];

interface BodyProps extends RecordProps {
  names: GlossaryNames | undefined;
  thisYear: number;
  exits: {
    explain: Explain;
    sajuChart: () => void;
    /** 사주 표를 만세력과 대운 탭으로 엽니다(A117). */
    luckChart: () => void;
    settings: () => void;
  };
}

/** 나 탭의 첫 화면. 내 원국을 다섯 섹션으로 보입니다(D16, V76, V77). */
export function MySajuScreen({
  state,
  onRetry,
  ...body
}: BodyProps & { state: AsyncState<SajuView<Chart>>; onRetry: () => unknown }) {
  const messages = useMessages();
  const { top } = useSafeAreaInsets();
  return (
    <View testID="my-saju" style={[styles.fill, { paddingTop: top }]}>
      <AppBar
        title={messages.mySajuBarTitle}
        titleSlotId="my-saju.bar.title"
        actions={[{ icon: 'gear', label: messages.settingsBarTitle, onPress: body.exits.settings }]}
      />
      <ScreenState
        state={state}
        onRetry={onRetry}
        skeleton={<MySajuSkeleton />}
        isStale={({ stale }) => stale}
        dataWithNotice={({ response }, notice) => (
          <Body {...body} chart={response} notice={notice} />
        )}
      />
    </View>
  );
}

function Body({
  chart,
  notice,
  names,
  thisYear,
  exits: { explain, sajuChart, luckChart },
  ...record
}: BodyProps & { chart: Chart; notice: React.ReactNode }) {
  const messages = useMessages();
  const { bottom } = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const stick = useStickToEnd(scroll);
  const text = createChartText({ chart, names, messages, explain });
  return (
    <ScrollView
      ref={scroll}
      {...stick}
      testID="my-saju.scroll"
      showsVerticalScrollIndicator={false}
      style={styles.fill}
      contentContainerStyle={[styles.content, { paddingBottom: bottom + space.s32 }]}
    >
      {notice}
      <TimeUnknownNotice chart={chart} />
      <View style={styles.sections}>
        <CardSection
          title={messages.mySajuChartTitle}
          titleSlotId="my-saju.chart.title"
          trailing={<SectionLink label={messages.mySajuChartLink} onPress={sajuChart} />}
          cardStyle={styles.natal}
        >
          <NatalPillars chart={chart} text={text} />
          <NatalOhaeng chart={chart} text={text} />
        </CardSection>
        <Section title={messages.mySajuIlganTitle} titleSlotId="my-saju.ilgan.title">
          <IlganCard chart={chart} explain={explain} />
        </Section>
        <Section title={messages.mySajuYongsinTitle} titleSlotId="my-saju.yongsin.title">
          <YongsinCard chart={chart} text={text} />
        </Section>
        <Section
          title={messages.mySajuFlowTitle}
          titleSlotId="my-saju.flow.title"
          trailing={<SectionLink label={messages.mySajuFlowLink} onPress={luckChart} />}
        >
          <LuckFlow chart={chart} thisYear={thisYear} text={text} />
        </Section>
        <Section title={messages.mySajuRecordTitle} titleSlotId="my-saju.record.title">
          <RecordSection {...record} names={names} explain={explain} />
        </Section>
      </View>
    </ScrollView>
  );
}

/** 이 화면에는 안내 문구의 자리가 따로 없어 server의 문장을 보입니다. 문장이 없으면 안내도 없습니다. */
function TimeUnknownNotice({ chart }: { chart: Chart }) {
  if (!isChartTimeUnknown(chart)) return null;
  const notice = chart.notices.find(({ code }) => code === 'time_unknown');
  const message = notice && noticeTextOf(notice);
  if (!message) return null;
  return (
    <View style={styles.notice}>
      <NoticeBanner variant="time-unknown" message={message} />
    </View>
  );
}

/** 사주 성향 풀이: 일간을 소개하는 첫 문장과 이어지는 문장. */
function IlganCard({ chart, explain }: { chart: Chart; explain: Explain }) {
  const head = writtenTextOf(chart.ilganHead);
  const body = writtenTextOf(chart.ilganBody);
  if (!head && !body) return null;
  const onTerm = (termId: string) => explain({ kind: 'term', termId });
  return (
    <SectionCard style={styles.ilgan}>
      {head && (
        <SentenceBlock variant="card" text={head} slotId="my-saju.ilgan.head" onTerm={onTerm} />
      )}
      {body && (
        <SentenceBlock variant="body" text={body} slotId="my-saju.ilgan.body" onTerm={onTerm} />
      )}
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: space.s20, paddingTop: space.s8 },
  /** 배너가 스스로 두는 간격에 더합니다. */
  notice: { marginBottom: space.s16 },
  sections: { gap: sectionHeader.sectionGap },
  natal: { gap: space.s24 },
  ilgan: { gap: sectionHeader.contentGap },
});
