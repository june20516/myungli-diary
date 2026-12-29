import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  draftOfSchedule,
  isSavable,
  type ScheduleDraft,
  timePartsOf,
  timeTextOf,
} from '../model/schedule-draft';

import type { components } from '@/core/api/gen/schema';
import { type CalendarDate, isSupportedDate } from '@/core/clock/calendar-date';
import { useMessages } from '@/core/l10n/messages-context';
import { PrimaryButton } from '@/design/components/action/primary-button';
import { NoticeBanner } from '@/design/components/feedback/notice-banner';
import { SkeletonBlock, SkeletonTextLines } from '@/design/components/feedback/skeleton';
import { ActionsPage } from '@/design/components/frame/actions-page';
import { InnerPage } from '@/design/components/frame/inner-page';
import { SolarDatePicker } from '@/design/components/input/date-picker';
import { Segmented } from '@/design/components/input/segmented';
import { TextField, textField } from '@/design/components/input/text-field';
import { TimePicker, timePicker } from '@/design/components/input/time-picker';
import { RenderedTextView } from '@/design/components/sentence/rendered-text-view';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

type Schemas = components['schemas'];

/** 글자 수의 상한(계약 `ScheduleInput`). */
const limits = { title: 100, memo: 2000 } as const;
/** 시간 지정으로 처음 바꿀 때 휠이 시작하는 시각. */
const DEFAULT_TIME = '09:00';

const newDraft = (date: CalendarDate): ScheduleDraft => ({
  date,
  allDay: true,
  time: null,
  isTimeTouched: false,
  title: '',
  memo: '',
});

/** 저장할 입력. 제목은 앞뒤 공백을 떼고, 공백뿐인 메모는 없는 것으로 봅니다. */
const withoutBlanks = (draft: ScheduleDraft): ScheduleDraft => ({
  ...draft,
  title: draft.title.trim(),
  memo: draft.memo.trim() === '' ? '' : draft.memo,
});

/** 일정 만들기, 고치기, 지우기(D47, A34~A37). 저장하고 지우는 일은 부르는 쪽이 합니다. */
export function EventEditScreen({
  original,
  initialDate,
  isBusy,
  isOffline,
  characterHintOf,
  onSave,
  onDelete,
}: {
  /** 고치는 일정. 새 일정이면 없습니다. */
  original: Schemas['Schedule'] | undefined;
  /** 새 일정의 날짜. */
  initialDate: CalendarDate;
  /** 저장하거나 지우는 중인지. 입력을 막습니다. */
  isBusy: boolean;
  /** 마지막 저장이나 지우기가 연결하지 못해 실패했는지. */
  isOffline: boolean;
  /** 그날의 성격 한 줄. */
  characterHintOf: (date: CalendarDate) => ReactNode;
  onSave: (draft: ScheduleDraft) => void;
  onDelete: () => void;
}) {
  const messages = useMessages();
  const [draft, setDraft] = useState(() =>
    original ? draftOfSchedule(original) : newDraft(initialDate),
  );
  /** 휠의 날짜. 지원하지 않는 날짜(1900-01-01~30)에도 멈출 수 있습니다. */
  const [wheelDate, setWheelDate] = useState(draft.date);
  const change = (changed: Partial<ScheduleDraft>) => {
    setDraft((before) => ({ ...before, ...changed }));
  };
  const typed = withoutBlanks(draft);
  const canSave = isSavable(typed) && isSupportedDate(wheelDate);

  return (
    <InnerPage screenId="event-edit" title={messages.eventEditBarTitle}>
      <ActionsPage
        actionsGap={space.s8}
        contentStyle={styles.content}
        actions={
          <>
            <PrimaryButton
              label={messages.eventEditSave}
              testID="event-edit.save.cta"
              loading={isBusy}
              onPress={
                canSave
                  ? () => {
                      onSave(typed);
                    }
                  : undefined
              }
            />
            {original && (
              <PrimaryButton
                variant="quiet"
                label={messages.eventEditDelete}
                testID="event-edit.delete.cta"
                onPress={isBusy ? undefined : onDelete}
              />
            )}
          </>
        }
      >
        <NoticeBanner
          variant="offline"
          message={messages.eventEditOfflineNotice}
          present={isOffline}
          testID="event-edit.offline.notice"
        />
        {characterHintOf(draft.date)}
        <View style={styles.section}>
          <TextField
            slotId="event-edit.title.hint"
            label={messages.eventEditTitleHint}
            placeholder={messages.eventEditTitleHint}
            value={draft.title}
            onChangeText={(title) => {
              change({ title });
            }}
            maxLength={limits.title}
            isDisabled={isBusy}
          />
        </View>
        <View style={styles.section}>
          <FieldLabel text={messages.eventEditDateLabel} />
          <View testID="event-edit-date" pointerEvents={isBusy ? 'none' : 'auto'}>
            <SolarDatePicker
              value={wheelDate}
              onChange={(date) => {
                setWheelDate(date);
                if (isSupportedDate(date)) change({ date });
              }}
            />
          </View>
        </View>
        <View style={styles.section}>
          <FieldLabel text={messages.eventEditTimeLabel} />
          <Segmented
            label={messages.eventEditTimeLabel}
            items={[
              { value: true, label: messages.eventEditAllDay },
              { value: false, label: messages.eventEditTimed },
            ]}
            selected={draft.allDay}
            onChange={
              isBusy
                ? undefined
                : (allDay) => {
                    // 시각이 없던 일정이면 휠이 처음 보이는 시각을 고른 것으로 봅니다.
                    const needsTime = !allDay && draft.time === null;
                    change({
                      allDay,
                      ...(needsTime && { time: DEFAULT_TIME, isTimeTouched: true }),
                    });
                  }
            }
          />
          {!draft.allDay && draft.time !== null && (
            <View
              testID="event-edit-time"
              pointerEvents={isBusy ? 'none' : 'auto'}
              style={styles.time}
            >
              <TimePicker
                value={timePartsOf(draft.time, timePicker.minuteStep)}
                onChange={(time) => {
                  change({ time: timeTextOf(time), isTimeTouched: true });
                }}
              />
            </View>
          )}
        </View>
        <View style={styles.section}>
          <TextField
            slotId="event-edit.memo.hint"
            label={messages.eventEditMemoHint}
            placeholder={messages.eventEditMemoHint}
            value={draft.memo}
            onChangeText={(memo) => {
              change({ memo });
            }}
            maxLength={limits.memo}
            maxLines={textField.maxLines}
            isDisabled={isBusy}
          />
        </View>
      </ActionsPage>
    </InnerPage>
  );
}

/** 그날의 성격 한 줄. 받지 못했으면 줄이 없습니다. 이 화면의 용어는 누를 수 없습니다(V28). */
export function EventCharacterHint({
  text,
}: {
  text: Schemas['RenderedText'] | 'loading' | undefined;
}) {
  const { colors } = useTheme();
  return (
    <View testID="event-edit.character.hint">
      {text === 'loading' && (
        <SkeletonBlock>
          <SkeletonTextLines type="captionLg" />
        </SkeletonBlock>
      )}
      {text !== undefined && text !== 'loading' && (
        <RenderedTextView text={text} type="captionLg" color={colors.textSecondary} />
      )}
    </View>
  );
}

function FieldLabel({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <AppText type="labelMd" color={colors.textSecondary} style={styles.label}>
      {text}
    </AppText>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: space.s8 },
  section: { marginTop: space.s24 },
  label: { marginBottom: space.s8 },
  time: { marginTop: space.s12 },
});
