import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';

import type { AccountServices } from './account-services';
import { useAppServices } from './app-services-context';
import { useDepthSheets } from './use-depth-sheets';
import { useDiaryExits } from './use-diary-exits';
import { useOpenScreen } from './use-open-screen';

import type { components } from '@/core/api/gen/schema';
import { type CalendarDate, monthOf, partsOfDate } from '@/core/clock/calendar-date';
import { useToday } from '@/core/clock/clock-context';
import { datedPathOf, schedulePathOf } from '@/core/ia/dated-path';
import { formatDate } from '@/core/l10n/date-format';
import { useLanguage } from '@/core/l10n/messages-context';
import type { SajuView } from '@/core/query/saju-queries';
import { useSheets } from '@/design/components/frame/sheet-host';
import { calendarDayOf } from '@/features/calendar/application/calendar-query';
import { DaySheet } from '@/features/calendar/presentation/day-sheet';
import { diariesOnOptions } from '@/features/diary/application/diary-queries';
import { glossaryOptions } from '@/features/glossary/application/glossary-query';
import { useSchedulesOn } from '@/features/schedule/application/schedule-queries';

/** 그날 시트를 엽니다. 달력의 날짜와 오늘 화면의 일정이 함께 씁니다. 시트가 닫히면 끝납니다. */
export function useDaySheet(account: AccountServices): (date: CalendarDate) => Promise<unknown> {
  const sheets = useSheets();
  const language = useLanguage();
  return (date) =>
    sheets.open({
      size: 'full',
      // 제목이 아직 없는 동안에도 어느 날인지 알립니다.
      label: formatDate(language, 'MMMMEEEEd', partsOfDate(date)),
      screenId: 'day-sheet',
      content: () => <AccountDaySheet account={account} date={date} />,
    });
}

function AccountDaySheet({ account, date }: { account: AccountServices; date: CalendarDate }) {
  const { reporter, reportDictionaryGaps } = useAppServices();
  const { calendar, saju, scheduleEditor } = account;
  const openScreen = useOpenScreen();
  const { explain } = useDepthSheets(account);
  const { writeDiary, viewDiary } = useDiaryExits();
  const month = monthOf(date);
  const day = useQuery({
    ...calendar.optionsOf(month),
    select: useCallback(
      ({ response }: SajuView<components['schemas']['Calendar']>) => calendarDayOf(response, date),
      [date],
    ),
  });
  const schedules = useSchedulesOn(account.schedules, date);
  const canWrite = date <= useToday();
  const diaries = useQuery({
    ...diariesOnOptions(account.diaries, date, reporter),
    enabled: canWrite,
  });

  return (
    <DaySheet
      date={date}
      day={day}
      onRetry={() => saju.reload(calendar.sourceOf(month))}
      names={useQuery(glossaryOptions(account.glossary, useLanguage()))}
      schedules={schedules}
      onRetrySchedules={() => void schedules.refetch()}
      diaries={canWrite ? diaries.data : null}
      onDictionaryGaps={reportDictionaryGaps}
      exits={{
        explain,
        addEvent: () => {
          openScreen('event-edit', datedPathOf('event-edit', date));
        },
        editEvent: (schedule) => {
          scheduleEditor.handOver(schedule);
          openScreen('event-edit', schedulePathOf(schedule.id));
        },
        writeDiary: () => {
          writeDiary(date);
        },
        viewDiary,
      }}
    />
  );
}
