import { useQueries, useQuery } from '@tanstack/react-query';
import { useNavigation } from 'expo-router';
import { useEffect, useEffectEvent, useMemo, useState } from 'react';

import { OfflineError } from '@/core/api/app-error';
import {
  type CalendarDate,
  type CalendarMonth,
  monthOf,
  supportedGridRange,
} from '@/core/clock/calendar-date';
import { useToday } from '@/core/clock/clock-context';
import { datedPathOf } from '@/core/ia/dated-path';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { useRetryHold } from '@/design/components/feedback/use-retry-hold';
import { useSheets } from '@/design/components/frame/sheet-host';
import { neighborMonthsOf } from '@/features/calendar/application/calendar-query';
import { monthCellsOf } from '@/features/calendar/application/day-cell-data';
import { CalendarScreen } from '@/features/calendar/presentation/calendar-screen';
import { ColorRuleSheet } from '@/features/calendar/presentation/color-rule-sheet';
import { diaryDatesOptions } from '@/features/diary/application/diary-queries';
import { schedulesOptions } from '@/features/schedule/application/schedule-queries';
import { AccountScreen } from '@/shell/account-screen';
import type { AccountServices } from '@/shell/account-services';
import { useAppServices } from '@/shell/app-services-context';
import { useTabReselect } from '@/shell/tab-reselect';
import { useDaySheet } from '@/shell/use-day-sheet';
import { useGlossary } from '@/shell/use-diary-days';
import { useOpenScreen } from '@/shell/use-open-screen';

export default function CalendarRoute() {
  return <AccountScreen>{(account) => <Calendar account={account} />}</AccountScreen>;
}

function Calendar({ account }: { account: AccountServices }) {
  const { calendar, saju } = account;
  const { today, month, selected, todayFocusRequest, setMonth, select } = useShownMonth();
  const { data, error, isFetching } = useQuery(calendar.optionsOf(month));
  // 보이는 동안 앞뒤 달을 받아 둡니다. 받지 못한 달은 그 달을 열 때 다시 받습니다.
  useQueries({ queries: neighborMonthsOf(month).map(calendar.optionsOf) });
  const marks = useMarks(account, month);
  const { isHolding, retry } = useRetryHold(isFetching);
  const isLoading = isHolding || (!data && isFetching);

  const messages = useMessages();
  const language = useLanguage();
  const glossary = useGlossary(account) ?? null;
  const { diaryDates, schedules } = marks;
  const days = data?.response.days;
  const cellOf = useMemo(
    () =>
      monthCellsOf({
        ...{ messages, language, glossary, today, diaryDates, schedules },
        days: days ?? [],
      }),
    [messages, language, glossary, today, diaryDates, schedules, days],
  );

  const openScreen = useOpenScreen();
  const openDaySheet = useDaySheet(account);
  const openColorRule = useColorRuleSheet(account);

  return (
    <CalendarScreen
      {...{ month, today, selected, todayFocusRequest, cellOf, isLoading }}
      {...(isHolding && { skeletonDelay: 0 })}
      failure={data || isLoading ? null : error}
      isOffline={data !== undefined && [error, marks.error].some(isOffline)}
      onRetry={() => {
        retry(() => Promise.all([saju.reload(calendar.sourceOf(month)), marks.reload()]));
      }}
      onSelect={(date) => {
        select(date);
        void openDaySheet(date);
      }}
      onMonthChange={setMonth}
      onAddEvent={() => {
        openScreen('event-edit', datedPathOf('event-edit', selected));
      }}
      onRulePress={openColorRule}
    />
  );
}

const isOffline = (error: Error | null) => error instanceof OfflineError;

/**
 * 보이는 달과 고른 날. 달을 넘기거나 날을 고르기 전에는 오늘을 따라가, 화면을 연 채 자정을 넘기면 함께 옮겨 갑니다.
 * 달력 탭을 다시 누르면 오늘로 돌아갑니다(V127).
 */
function useShownMonth() {
  const today = useToday();
  const [month, setMonth] = useState<CalendarMonth | null>(null);
  const [picked, setPicked] = useState<CalendarDate | null>(null);
  const [todayFocusRequest, setTodayFocusRequest] = useState(0);
  useTabReselect('calendar', () => {
    setMonth(null);
    setPicked(null);
    setTodayFocusRequest((count) => count + 1);
  });
  return {
    today,
    month: month ?? monthOf(today),
    selected: picked ?? today,
    todayFocusRequest,
    setMonth,
    /** 날을 고르면 보이는 달도 붙잡습니다. 달이 바뀌는 자정에 고른 날이 화면에서 사라지지 않습니다. */
    select: (date: CalendarDate) => {
      setPicked(date);
      setMonth(month ?? monthOf(today));
    },
  };
}

const NO_DATES: ReadonlySet<CalendarDate> = new Set();
const NO_SCHEDULES = [] as const;

/** 격자에 표시하는 일기를 쓴 날과 일정. 범위는 지원하는 날짜로 자릅니다(D41). */
function useMarks({ diaries, schedules }: AccountServices, month: CalendarMonth) {
  const { reporter } = useAppServices();
  const diaryDates = useQuery(diaryDatesOptions(diaries, month, reporter));
  const events = useQuery({
    ...schedulesOptions(schedules, supportedGridRange(month)),
    // 받지 못한 채 남은 달은 그 달로 넘어올 때 다시 받습니다.
    staleTime: ({ state }) => (state.status === 'error' ? 0 : Infinity),
  });
  const refetchFailed = async () => {
    if (events.isError && !events.isFetching) await events.refetch();
  };

  // 다른 탭이나 화면에서 돌아올 때도 다시 받습니다.
  const navigation = useNavigation();
  const onFocus = useEffectEvent(refetchFailed);
  useEffect(() => navigation.addListener('focus', () => void onFocus()), [navigation]);

  return {
    diaryDates: diaryDates.data ?? NO_DATES,
    schedules: events.data ?? NO_SCHEDULES,
    error: events.error,
    reload: () => Promise.all([diaryDates.refetch(), refetchFailed()]),
  };
}

function useColorRuleSheet(account: AccountServices): () => Promise<unknown> {
  const sheets = useSheets();
  const { colorRuleSheetSheetTitle } = useMessages();
  return () =>
    sheets.open({
      size: 'half',
      label: colorRuleSheetSheetTitle,
      screenId: 'color-rule-sheet',
      content: () => <AccountColorRuleSheet account={account} />,
    });
}

function AccountColorRuleSheet({ account }: { account: AccountServices }) {
  const { reportDictionaryGaps } = useAppServices();
  return <ColorRuleSheet names={useGlossary(account)} onDictionaryGaps={reportDictionaryGaps} />;
}
