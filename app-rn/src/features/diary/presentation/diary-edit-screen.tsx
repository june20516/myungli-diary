import { type Ref, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

import { type DiaryEditor, type DiaryEditState, isBlank } from '../application/diary-editor';
import { canSwapGuide } from '../model/diary-guide';

import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';
import { ganjiTextOf } from '@/core/l10n/ganji';
import type { Messages } from '@/core/l10n/messages';
import { useMessages } from '@/core/l10n/messages-context';
import type { GanjiText } from '@/core/l10n/saju-labels';
import { DateBlock } from '@/design/components/diary/date-block';
import {
  DiaryEditor as DiaryEditorPaper,
  type DiaryEditorHandle,
} from '@/design/components/diary/diary-editor';
import { DiaryPaperSkeleton } from '@/design/components/diary/diary-paper';
import { DraftIndicator } from '@/design/components/diary/draft-indicator';
import { EmptyState } from '@/design/components/feedback/empty-state';
import { NoticeBanner } from '@/design/components/feedback/notice-banner';
import { type AsyncState, ScreenState } from '@/design/components/feedback/screen-state';
import { EditAppBar } from '@/design/components/frame/app-bar';
import type { HanjaTagProps } from '@/design/components/sentence/hanja-tag';
import { InputScrollView } from '@/design/elements/input-scroll-view';
import type { TextInputHandle } from '@/design/text/app-text-input';
import { graphemeCount } from '@/design/text/graphemes';
import { space } from '@/design/tokens/gen/tokens';

const notOpened = createStore<DiaryEditState | null>(() => null);

/** 쓰는 중인 일기의 상태. 아직 열지 못했으면 null입니다. */
export const useDiaryEditState = (editor: DiaryEditor | null | undefined): DiaryEditState | null =>
  useStore<typeof notOpened | DiaryEditor['store']>(editor?.store ?? notOpened);

export interface DiaryEditScreenHandle {
  /** 저장이 끝난 종이의 움직임. 끝나면 완료됩니다. 그동안은 다시 저장할 수 없습니다. */
  celebrate: (tags: readonly HanjaTagProps[]) => Promise<void>;
}

/** 일기 한 편을 쓰고 고치는 화면. 저장은 위 앱 바에만 있습니다(V82). */
export function DiaryEditScreen({
  state,
  onRetry,
  newDate,
  onBack,
  onSave,
  ref,
}: {
  /** 없는 일기(다른 곳에서 지움)면 값이 null이고 안내만 둡니다. */
  state: AsyncState<DiaryEditor | null>;
  onRetry: () => unknown;
  /** 새 일기의 날짜. 여는 동안에도 날짜를 보입니다. */
  newDate: CalendarDate | undefined;
  onBack: () => void;
  onSave: () => void;
  ref: Ref<DiaryEditScreenHandle>;
}) {
  const messages = useMessages();
  const { top, bottom } = useSafeAreaInsets();
  const edit = useDiaryEditState(state.data);
  const input = useRef<TextInputHandle>(null);
  const paper = useRef<DiaryEditorHandle>(null);
  const [isWriting, setIsWriting] = useState(false);
  const [isCelebrating, setIsCelebrating] = useState(false);

  useImperativeHandle(ref, () => ({
    async celebrate(tags) {
      input.current?.blur();
      setIsCelebrating(true);
      await paper.current?.playSaveSequence(tags);
    },
  }));

  return (
    <View testID="diary-edit" style={[styles.fill, { paddingTop: top, paddingBottom: bottom }]}>
      <EditAppBar
        title={messages.diaryEditBarTitle}
        titleSlotId="diary-edit.bar.title"
        onBack={onBack}
        status={
          isWriting &&
          edit?.savedTo && (
            <DraftIndicator
              state={edit.savedTo}
              label={savedToLabel(messages, edit.savedTo)}
              length={graphemeCount(edit.body)}
              slotId="diary-edit.draft.status"
            />
          )
        }
        action={{
          label: messages.diaryEditSave,
          slotId: 'diary-edit.save.cta',
          isDisabled: !edit || isBlank(edit.body) || isCelebrating,
          isSaving: edit?.savedTo === 'saving',
          onPress: onSave,
        }}
      />
      <View style={styles.fill}>
        <ScreenState
          state={state}
          onRetry={onRetry}
          skeleton={<DiaryEditSkeleton date={newDate} />}
          isEmpty={(editor) => editor === null}
          empty={<EmptyState body={messages.errorDiaryNotFound} />}
          data={(editor) =>
            editor && (
              <DiaryEditBody
                editor={editor}
                input={input}
                paper={paper}
                onFocusChange={setIsWriting}
              />
            )
          }
        />
      </View>
    </View>
  );
}

function DiaryEditBody({
  editor,
  input,
  paper,
  onFocusChange,
}: {
  editor: DiaryEditor;
  input: Ref<TextInputHandle>;
  paper: Ref<DiaryEditorHandle>;
  onFocusChange: (isFocused: boolean) => void;
}) {
  const messages = useMessages();
  const { bottom } = useSafeAreaInsets();
  const { store, date } = editor;
  const diary = useStore(store, (state) => state.diary);
  const guide = useStore(store, (state) => state.guide);
  const dayPillar = useStore(store, (state) => state.dayPillar);
  const isOffline = useStore(store, (state) => state.isOffline);
  // 저장한 편의 질문은 바꿀 수 없습니다(`updateDiary`).
  const isGuideOpen = guide !== null && diary === null;
  return (
    <InputScrollView keyboardOverlapOffset={bottom} contentContainerStyle={styles.content}>
      <View style={styles.date}>
        <DateBlock date={date} iljin={iljinOf(messages, dayPillar)} />
      </View>
      <NoticeBanner
        variant="offline"
        message={messages.diaryEditOfflineNotice}
        present={isOffline}
        testID="diary-edit.offline.notice"
      />
      <DiaryEditorPaper
        ref={paper}
        inputRef={input}
        date={date}
        initialBody={store.getInitialState().body}
        onChangeBody={editor.write}
        onFocusChange={onFocusChange}
        placeholder={messages.diaryEditBodyPlaceholder}
        bodySlotId="diary-edit.body.placeholder"
        question={guide ? guide.candidates[guide.index]?.text : diary?.guideQuestion}
        isDetached={guide?.isDetached ?? false}
        {...(isGuideOpen && {
          onAttach: editor.attachQuestion,
          onDetach: editor.detachQuestion,
          ...(canSwapGuide(guide) && { onSwap: editor.swapQuestion }),
        })}
        slotIds={{
          question: 'diary-edit.guide.question',
          remove: 'diary-edit.guide.remove',
          attach: 'diary-edit.guide.attach',
        }}
      />
    </InputScrollView>
  );
}

const DiaryEditSkeleton = ({ date }: { date: CalendarDate | undefined }) => (
  <View style={styles.content}>
    {date && (
      <View style={styles.date}>
        <DateBlock date={date} iljin="loading" />
      </View>
    )}
    <DiaryPaperSkeleton variant="edit" index={1} />
  </View>
);

/** 일진 줄(W72). 받지 못했으면 줄이 없습니다. */
function iljinOf(
  messages: Messages,
  pillar: components['schemas']['Pillar'] | 'loading' | null,
): GanjiText | 'loading' | undefined {
  if (pillar === null) return undefined;
  if (pillar === 'loading') return pillar;
  const { shown, spoken } = ganjiTextOf(messages, pillar);
  return {
    shown: messages.diaryEditDateIljin({ pillar: shown }),
    spoken: messages.diaryEditDateIljin({ pillar: spoken }),
  };
}

const savedToLabel = (
  messages: Messages,
  savedTo: NonNullable<DiaryEditState['savedTo']>,
): string =>
  ({
    local: messages.diaryEditDraftStatusLocal,
    saving: messages.diaryEditDraftStatusSaving,
    saved: messages.diaryEditDraftStatusSaved,
  })[savedTo];

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: space.s20, paddingTop: space.s16, paddingBottom: space.s24 },
  date: { alignItems: 'flex-start', marginBottom: space.s24 },
});
