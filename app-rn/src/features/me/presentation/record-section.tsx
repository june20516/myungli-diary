import { useEffect } from 'react';

import type { Explain } from './chart-text';

import { appErrorOf } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import {
  DiarySummaryCard,
  DiarySummarySkeleton,
  skippedTagKeys,
} from '@/design/components/diary/diary-summary';
import { ErrorState } from '@/design/components/feedback/error-state';
import type { AsyncState } from '@/design/components/feedback/screen-state';
import { SKELETON_DELAY, SkeletonBlock } from '@/design/components/feedback/skeleton';
import { useRetryHold } from '@/design/components/feedback/use-retry-hold';
import { HanjaTag } from '@/design/components/sentence/hanja-tag';
import { tagContentOf } from '@/features/glossary/application/tag-content';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

type Schemas = components['schemas'];

export interface RecordProps {
  stats: AsyncState<Schemas['DiaryStats']>;
  onRetryStats: () => unknown;
  /** 그리지 못한 태그의 용어 id를 보고합니다. */
  onDictionaryGaps: (termIds: readonly string[]) => void;
}

/** 명리일기 회고. 따로 받으므로 받지 못해도 이 자리에만 오류를 보입니다(A119). */
export function RecordSection({
  stats: { data: stats, error, isFetching },
  onRetryStats,
  onDictionaryGaps,
  names,
  explain,
}: RecordProps & { names: GlossaryNames | undefined; explain: Explain }) {
  const { isHolding, retry } = useRetryHold(isFetching);
  const tagNameOf = ({ key }: Schemas['Tag']) => names?.valueName('tag', key) ?? undefined;

  useEffect(() => {
    // 사전을 받기 전에는 모든 태그의 이름이 없습니다.
    if (!stats || !names) return;
    const gaps = skippedTagKeys(stats, ({ key }) => names.valueName('tag', key) ?? undefined);
    onDictionaryGaps(gaps.map((key) => `tag.${key}`));
  }, [stats, names, onDictionaryGaps]);

  if (isHolding || (!stats && (isFetching || !error))) {
    return (
      <SkeletonBlock delay={isHolding ? 0 : SKELETON_DELAY}>
        <DiarySummarySkeleton />
      </SkeletonBlock>
    );
  }
  if (!stats) {
    return (
      <ErrorState
        testID="my-saju.record-error"
        error={appErrorOf(error)}
        isInline
        onRetry={() => {
          retry(onRetryStats);
        }}
      />
    );
  }
  return (
    <DiarySummaryCard
      stats={stats}
      tagNameOf={tagNameOf}
      onTagPress={({ key }) => {
        const tag = names && tagContentOf(key, names);
        return explain({
          kind: 'term',
          termId: `tag.${key}`,
          head: tag && <HanjaTag {...tag} />,
          diaryTag: key,
        });
      }}
    />
  );
}
