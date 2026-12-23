import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useState } from 'react';
import { useStore } from 'zustand';

import { type AppError, appErrorOf } from '@/core/api/app-error';
import { type CalendarDate, monthOf } from '@/core/clock/calendar-date';
import { useToday } from '@/core/clock/clock-context';
import { dateOfQuery, firstOf, type QueryValue } from '@/core/ia/dated-path';
import { pathOf } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { useGoBack } from '@/core/navigation/go-back';
import { isConnectivityError } from '@/core/storage/cache-first';
import { useDialogs } from '@/design/components/feedback/feedback-host';
import { useToast } from '@/design/components/feedback/toast';
import { ScheduleGone } from '@/features/schedule/application/schedule-editor';
import type { ScheduleDraft } from '@/features/schedule/model/schedule-draft';
import {
  EventCharacterHint,
  EventEditScreen,
} from '@/features/schedule/presentation/event-edit-screen';
import { AccountScreen } from '@/shell/account-screen';
import type { AccountServices } from '@/shell/account-services';
import { useHoldGoingBack } from '@/shell/use-hold-going-back';

/** `?id=`면 넘겨받은 일정을 고치고, 아니면 `?date=`(없으면 오늘)의 새 일정입니다. */
export default function EventEditRoute() {
  const params = useLocalSearchParams<{ id?: string | string[]; date?: string | string[] }>();
  return (
    <AccountScreen>
      {(account) => <EventEdit account={account} id={firstOf(params.id)} date={params.date} />}
    </AccountScreen>
  );
}

function EventEdit({
  account,
  id,
  date,
}: {
  account: AccountServices;
  id: string | undefined;
  date: QueryValue;
}) {
  const { scheduleEditor: editor, calendar } = account;
  const today = useToday();
  const [original] = useState(() => editor.received(id));
  const [initialDate] = useState(() => dateOfQuery(date) ?? today);
  const [isOffline, setOffline] = useState(false);
  const isBusy = useStore(editor.store, (state) => state.isBusy);
  const allowGoingBack = useHoldGoingBack(isBusy);
  const messages = useMessages();
  const dialogs = useDialogs();
  const showToast = useToast();
  const router = useRouter();
  const navigation = useNavigation();
  const goBack = useGoBack();

  /** 저장하거나 지우고, 끝났으면 닫습니다. 처리 중에 다시 눌러 무시됐으면 그대로 둡니다. */
  async function closeAfter(
    work: () => Promise<boolean>,
    failureOf: (error: AppError) => { message: string; testID?: string },
  ): Promise<void> {
    const result = await work().catch((error: unknown) =>
      error instanceof ScheduleGone ? error : appErrorOf(error),
    );
    if (result === false || !navigation.isFocused()) return;
    if (result instanceof Error && !(result instanceof ScheduleGone)) {
      const isCut = isConnectivityError(result);
      setOffline(isCut);
      const { message, ...options } = failureOf(result);
      if (!isCut) showToast(message, options);
      return;
    }
    // 이미 없는 일정이면 목록은 편집기가 다시 받았으므로, 알리고 닫습니다(A41).
    if (result instanceof ScheduleGone) showToast(messages.errorUnexpected);
    allowGoingBack();
    if (goBack) goBack();
    else router.replace(pathOf('calendar'));
  }

  const save = (draft: ScheduleDraft) =>
    closeAfter(
      async () => (await editor.save(draft, original)) !== null,
      () => ({ message: messages.eventEditSaveFailed, testID: 'event-edit.save.failed' }),
    );

  async function remove(): Promise<void> {
    if (!original) return;
    const isConfirmed = await dialogs.ask({
      variant: 'destructive',
      title: messages.eventEditDeleteConfirm,
      confirm: messages.eventEditDeleteConfirmDelete,
      cancel: messages.eventEditDeleteConfirmCancel,
      testID: 'event-edit.delete.confirm',
    });
    if (!isConfirmed || !navigation.isFocused()) return;
    await closeAfter(
      () => editor.delete(original),
      (error) => ({ message: errorMessage(messages, error) }),
    );
  }

  return (
    <EventEditScreen
      original={original}
      initialDate={initialDate}
      isBusy={isBusy}
      isOffline={isOffline}
      characterHintOf={(day) => <CharacterHint calendar={calendar} date={day} />}
      onSave={(draft) => void save(draft)}
      onDelete={() => void remove()}
    />
  );
}

function CharacterHint({
  calendar,
  date,
}: Pick<AccountServices, 'calendar'> & { date: CalendarDate }) {
  const { data, isFetching } = useQuery(calendar.optionsOf(monthOf(date)));
  const day = data?.response.days.find((candidate) => candidate.date === date);
  return <EventCharacterHint text={!data && isFetching ? 'loading' : day?.characterReason.text} />;
}
