import { type ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isChartTimeUnknown } from '../application/chart-query';

import { createChartText, type Explain } from './chart-text';
import { SajuChartHead } from './saju-chart-head';
import { LuckTab, LuckTabSkeleton } from './saju-chart-luck-tab';
import { NatalTab, NatalTabSkeleton } from './saju-chart-natal-tab';

import type { components } from '@/core/api/gen/schema';
import { useMessages } from '@/core/l10n/messages-context';
import type { SajuView } from '@/core/query/saju-queries';
import { NoticeBanner } from '@/design/components/feedback/notice-banner';
import { type AsyncState, ScreenState } from '@/design/components/feedback/screen-state';
import { SeepOnChange } from '@/design/components/feedback/seep-presence';
import { InnerPage } from '@/design/components/frame/inner-page';
import { Segmented } from '@/design/components/input/segmented';
import { space } from '@/design/tokens/gen/tokens';
import type { EvidenceRequest } from '@/features/depth/model/depth-content';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

type Schemas = components['schemas'];
type Chart = Schemas['Chart'];

/** 원국 탭과 만세력과 대운 탭. */
export type SajuChartTab = 'natal' | 'luck';

interface BodyProps {
  names: GlossaryNames | undefined;
  thisYear: number;
  explain: Explain;
  openEvidence: (request: EvidenceRequest) => unknown;
}

/** 사주 표(D57). 머리와 탭 고르기도 탭 내용과 함께 스크롤합니다. 고른 탭은 기억하지 않습니다. */
export function SajuChartScreen({
  state,
  onRetry,
  profile,
  initialTab,
  ...body
}: BodyProps & {
  state: AsyncState<SajuView<Chart>>;
  onRetry: () => unknown;
  profile: AsyncState<Schemas['Profile']>;
  initialTab: SajuChartTab;
}) {
  const messages = useMessages();
  const { bottom } = useSafeAreaInsets();
  const [tab, setTab] = useState(initialTab);
  return (
    <InnerPage screenId="saju-chart" title={messages.sajuChartBarTitle}>
      <ScrollView
        testID="saju-chart.scroll"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: bottom + space.s32 }]}
      >
        <View style={styles.inset}>
          <SajuChartHead profile={profile} chart={state} />
        </View>
        <View style={[styles.inset, styles.tabs]}>
          <Segmented
            items={[
              { value: 'natal', label: messages.sajuChartTabNatal },
              { value: 'luck', label: messages.sajuChartTabLuck },
            ]}
            selected={tab}
            onChange={setTab}
            label={messages.sajuChartBarTitle}
          />
        </View>
        <ScreenState
          state={state}
          onRetry={onRetry}
          isInline
          skeleton={
            <View style={styles.inset}>
              {tab === 'natal' ? <NatalTabSkeleton /> : <LuckTabSkeleton />}
            </View>
          }
          isStale={({ stale }) => stale}
          dataWithNotice={({ response }, notice) => (
            <Body {...body} chart={response} tab={tab} notice={notice} />
          )}
        />
      </ScrollView>
    </InnerPage>
  );
}

function Body({
  chart,
  tab,
  notice,
  names,
  thisYear,
  explain,
  openEvidence,
}: BodyProps & { chart: Chart; tab: SajuChartTab; notice: ReactNode }) {
  const messages = useMessages();
  const text = createChartText({ chart, names, messages, explain });
  return (
    <View style={styles.inset}>
      {notice}
      {isChartTimeUnknown(chart) && (
        <View style={styles.notice}>
          <NoticeBanner
            variant="time-unknown"
            message={messages.sajuChartTimeUnknownNotice}
            testID="saju-chart.time-unknown.notice"
          />
        </View>
      )}
      <SeepOnChange changeKey={tab}>
        {tab === 'natal' ? (
          <NatalTab chart={chart} text={text} openEvidence={openEvidence} />
        ) : (
          <LuckTab chart={chart} text={text} thisYear={thisYear} />
        )}
      </SeepOnChange>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: space.s8 },
  // 오류 문구는 제 여백만 두므로 스크롤 전체가 아니라 내용마다 좌우를 비웁니다.
  inset: { paddingHorizontal: space.s20 },
  /** 배너가 스스로 두는 간격에 더합니다. */
  notice: { marginBottom: space.s16 },
  tabs: { paddingVertical: space.s16 },
});
