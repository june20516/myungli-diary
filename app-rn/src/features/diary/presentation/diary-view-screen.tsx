import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dayKindTagOf, diaryTagsOf, type Explain } from './diary-tags';

import type { components } from '@/core/api/gen/schema';
import { type CalendarDate, partsOfDate } from '@/core/clock/calendar-date';
import { formatDate } from '@/core/l10n/date-format';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { DiaryPage } from '@/design/components/diary/diary-page';
import { DiaryPaperSkeleton } from '@/design/components/diary/diary-paper';
import { EmptyState } from '@/design/components/feedback/empty-state';
import { type AsyncState, ScreenState } from '@/design/components/feedback/screen-state';
import { InnerPage } from '@/design/components/frame/inner-page';
import { DayKindTag, HanjaTagSkeleton } from '@/design/components/sentence/hanja-tag';
import { space } from '@/design/tokens/gen/tokens';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

type Diary = components['schemas']['Diary'];

interface BodyProps {
  names: GlossaryNames | undefined;
  explain: Explain;
}

/** 쓴 일기 한 편을 보는 화면. 없는 일기(다른 곳에서 지움)는 안내만 둡니다. */
export function DiaryViewScreen({
  state,
  onRetry,
  onEdit,
  onDelete,
  ...body
}: BodyProps & {
  state: AsyncState<Diary | null>;
  onRetry: () => unknown;
  onEdit: (diary: Diary) => void;
  onDelete: (diary: Diary) => void;
}) {
  const messages = useMessages();
  const language = useLanguage();
  const { bottom } = useSafeAreaInsets();
  const { data: diary } = state;
  const titleOf = ({ date }: Diary) =>
    messages.diaryViewBarTitle({
      date: formatDate(language, 'MMMd', partsOfDate(date as CalendarDate)),
    });
  return (
    <InnerPage
      screenId="diary-view"
      title={diary ? titleOf(diary) : ''}
      {...(diary && {
        actions: [
          {
            icon: 'pencilSimple',
            label: messages.diaryViewEditAction,
            onPress: () => {
              onEdit(diary);
            },
          },
          {
            icon: 'trash',
            label: messages.diaryViewDeleteAction,
            onPress: () => {
              onDelete(diary);
            },
          },
        ],
      })}
    >
      <View style={[styles.fill, { paddingBottom: bottom }]}>
        <ScreenState
          state={state}
          onRetry={onRetry}
          skeleton={<DiaryViewSkeleton />}
          isEmpty={(value) => value === null}
          empty={<EmptyState body={messages.errorDiaryNotFound} />}
          data={(value) => value && <DiaryViewBody {...body} diary={value} />}
        />
      </View>
    </InnerPage>
  );
}

function DiaryViewBody({
  diary: { date, body, dayKind, guideQuestion, tags },
  names,
  explain,
}: BodyProps & { diary: Diary }) {
  const messages = useMessages();
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.content, styles.lastContent]}
    >
      {/* 쓸 때 기록한 성격만 보입니다(D90 ①). 기록이 없는 옛 일기에는 줄이 없습니다. */}
      {dayKind && (
        <View testID="diary-view.character.label" style={styles.dayKind}>
          <DayKindTag {...dayKindTagOf(dayKind, messages, explain)} />
        </View>
      )}
      <DiaryPage
        date={date as CalendarDate}
        body={body}
        question={guideQuestion}
        tags={diaryTagsOf(tags.featured, names, explain)}
      />
    </ScrollView>
  );
}

const DiaryViewSkeleton = () => (
  <View style={styles.content}>
    <View style={styles.dayKind}>
      <HanjaTagSkeleton />
    </View>
    <DiaryPaperSkeleton variant="view" index={1} />
  </View>
);

const styles = StyleSheet.create({
  fill: { flex: 1 },
  lastContent: { paddingBottom: space.s32 },
  content: { paddingHorizontal: space.s20, paddingTop: space.s8 },
  dayKind: { alignItems: 'flex-start', marginBottom: space.s24 },
});
