import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type DiaryPages, hasNoDiaries } from '../application/use-diary-pages';

import { DiaryDays, DiaryDaysSkeleton } from './diary-days';
import type { Explain } from './diary-tags';

import { useMessages } from '@/core/l10n/messages-context';
import { EmptyState } from '@/design/components/feedback/empty-state';
import { type AsyncState, ScreenState } from '@/design/components/feedback/screen-state';
import { InnerPage } from '@/design/components/frame/inner-page';
import { SentenceBlock } from '@/design/components/sentence/sentence-block';
import { space } from '@/design/tokens/gen/tokens';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

/** 태그 하나가 붙은 일기를 모아 보는 화면(D47 ①). 제목은 태그 이름이고, 그 아래에 뜻을 한 줄 둡니다. */
export function TagDiaryScreen({
  tag,
  names,
  explain,
  children,
}: {
  tag: string;
  names: GlossaryNames | undefined;
  explain: Explain;
  children: ReactNode;
}) {
  const messages = useMessages();
  // 사전을 받기 전에는 태그 키를 보이지 않고 비워 둡니다.
  const name = names?.valueName('tag', tag);
  const meaning = names?.meaningOf(`tag.${tag}`);
  return (
    <InnerPage screenId="tag-diary" title={name ? messages.tagDiaryBarTitle({ tag: name }) : ''}>
      {meaning && (
        <View style={styles.meaning}>
          <SentenceBlock
            variant="body"
            text={meaning}
            slotId="tag-diary.tag.meaning"
            onTerm={(termId) => explain({ kind: 'term', termId })}
          />
        </View>
      )}
      <View style={styles.fill}>{children}</View>
    </InnerPage>
  );
}

export const TagDiaryEmpty = () => (
  <EmptyState body={useMessages().tagDiaryEmptyBody} testID="tag-diary.empty.body" />
);

/** 모아 본 일기 목록. */
export function TagDiaryList({
  state,
  onRetry,
  ...days
}: {
  state: AsyncState<DiaryPages>;
  onRetry: () => unknown;
} & Omit<ComponentProps<typeof DiaryDays>, 'pages' | 'notice' | 'bottomInset'>) {
  const { bottom } = useSafeAreaInsets();
  return (
    <ScreenState
      state={state}
      onRetry={onRetry}
      skeleton={<DiaryDaysSkeleton />}
      isEmpty={hasNoDiaries}
      empty={<TagDiaryEmpty />}
      dataWithNotice={(pages, notice) => (
        <DiaryDays {...days} pages={pages} notice={notice} bottomInset={bottom + space.s32} />
      )}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  meaning: { paddingHorizontal: space.s20, paddingTop: space.s8, paddingBottom: space.s16 },
});
