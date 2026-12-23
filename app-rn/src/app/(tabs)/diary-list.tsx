import { useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import type { CalendarDate } from '@/core/clock/calendar-date';
import { useToday } from '@/core/clock/clock-context';
import { datedPathOf } from '@/core/ia/dated-path';
import { useMessages } from '@/core/l10n/messages-context';
import { useSheets } from '@/design/components/frame/sheet-host';
import { diaryPagesOptions } from '@/features/diary/application/diary-queries';
import { tagsInPages, useDiaryPages } from '@/features/diary/application/use-diary-pages';
import { DiaryListScreen } from '@/features/diary/presentation/diary-list-screen';
import { PickDateSheet } from '@/features/diary/presentation/pick-date-sheet';
import { AccountScreen } from '@/shell/account-screen';
import type { AccountServices } from '@/shell/account-services';
import { useAppServices } from '@/shell/app-services-context';
import { useDiaryDays, useReportTagGaps } from '@/shell/use-diary-days';
import { useOpenScreen } from '@/shell/use-open-screen';

export default function DiaryListRoute() {
  return <AccountScreen>{(account) => <DiaryList account={account} />}</AccountScreen>;
}

function DiaryList({ account }: { account: AccountServices }) {
  const { diaries } = account;
  const { reporter } = useAppServices();
  const messages = useMessages();
  const sheets = useSheets();
  const openScreen = useOpenScreen();
  const today = useToday();
  const client = useQueryClient();
  const days = useDiaryDays(account);
  const { state, nextPage, reload, loadMore } = useDiaryPages(diaries, null);
  useReportTagGaps(tagsInPages(state.data), days.names);

  // 들어올 때마다 다시 묻습니다. 받는 동안에는 받아 둔 목록이 그대로 보입니다(A45).
  useFocusEffect(
    useCallback(() => {
      const { queryKey } = diaryPagesOptions(diaries, null);
      if (client.getQueryData(queryKey)) void client.invalidateQueries({ queryKey });
    }, [client, diaries]),
  );

  const pickDate = async () => {
    const date = await sheets.open<CalendarDate>({
      size: 'half',
      label: messages.diaryListPickDateCta,
      content: (close) => <PickDateSheet {...{ today, diaries, reporter }} onPick={close} />,
    });
    if (date) openScreen('diary-edit', datedPathOf('diary-edit', date));
  };

  return (
    <DiaryListScreen
      {...days}
      state={state}
      onRetry={reload}
      nextPage={nextPage}
      onLoadMore={loadMore}
      onPickDate={() => void pickDate()}
    />
  );
}
