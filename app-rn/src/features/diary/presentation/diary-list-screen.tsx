import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type DiaryPages, hasNoDiaries } from '../application/use-diary-pages';

import { DiaryDays, DiaryDaysSkeleton } from './diary-days';

import { useMessages } from '@/core/l10n/messages-context';
import {
  FLOATING_BUTTON_LIST_INSET,
  FloatingButton,
} from '@/design/components/action/floating-button';
import { PrimaryButton } from '@/design/components/action/primary-button';
import { EmptyState } from '@/design/components/feedback/empty-state';
import { type AsyncState, ScreenState } from '@/design/components/feedback/screen-state';
import { AppBar } from '@/design/components/frame/app-bar';

/** 일기 탭의 첫 화면. 쓴 일기를 최근부터 보이고, 날짜를 골라 새로 씁니다(D49). */
export function DiaryListScreen({
  state,
  onRetry,
  onPickDate,
  ...days
}: {
  state: AsyncState<DiaryPages>;
  onRetry: () => unknown;
  /** 날짜 고르기를 엽니다. */
  onPickDate: () => void;
} & Omit<ComponentProps<typeof DiaryDays>, 'pages' | 'notice' | 'bottomInset'>) {
  const messages = useMessages();
  const { top, bottom } = useSafeAreaInsets();
  const writeButton = (
    <PrimaryButton
      label={messages.diaryListPickDateCta}
      leadingIcon="pencilSimple"
      onPress={onPickDate}
      testID="diary-list.pick-date.cta"
    />
  );
  return (
    <View testID="diary-list" style={[styles.fill, { paddingTop: top }]}>
      <AppBar title={messages.diaryListBarTitle} titleSlotId="diary-list.bar.title" />
      <ScreenState
        state={state}
        onRetry={onRetry}
        skeleton={<DiaryDaysSkeleton />}
        isEmpty={hasNoDiaries}
        empty={
          <EmptyState
            body={messages.diaryListEmptyBody}
            action={writeButton}
            testID="diary-list.empty.body"
          />
        }
        dataWithNotice={(pages, notice) => (
          <DiaryDays
            {...days}
            pages={pages}
            notice={notice}
            bottomInset={bottom + FLOATING_BUTTON_LIST_INSET}
          />
        )}
      />
      {/* 빈 화면은 안내 아래에 같은 버튼이 있고, 받는 중과 오류에는 없습니다(V58). */}
      {state.data && !hasNoDiaries(state.data) && <FloatingButton>{writeButton}</FloatingButton>}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
