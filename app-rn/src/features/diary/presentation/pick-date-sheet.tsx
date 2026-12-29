import { useQueries, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { diariesOnOptions, diaryDatesOptions } from '../application/diary-queries';
import type { DiaryRepository } from '../data/diary-repository';
import { diaryWriteEntryOf } from '../model/diary-list';

import { type CalendarDate, monthOf, partsOfDate } from '@/core/clock/calendar-date';
import { formatDate } from '@/core/l10n/date-format';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import { MonthDatePicker } from '@/design/components/input/month-date-picker';

const NO_DATES: ReadonlySet<CalendarDate> = new Set();

/**
 * 일기를 쓸 날짜를 고르는 시트(A51). 이미 쓴 날도 고를 수 있고, 열 편을 다 쓴 날만 막습니다(D83 ②). 그날 일기를
 * 받는 동안이나 받지 못하면 쓸 수 있는 날로 봅니다. 저장할 때 server가 막습니다(A69).
 */
export function PickDateSheet({
  today,
  diaries,
  reporter,
  onPick,
}: {
  today: CalendarDate;
  diaries: DiaryRepository;
  reporter: CrashReporter;
  onPick: (date: CalendarDate) => void;
}) {
  const messages = useMessages();
  const language = useLanguage();
  const [month, setMonth] = useState(() => monthOf(today));
  /** 시트가 열린 동안 고른 날들. 되돌아온 날을 다시 묻지 않게 모두 붙잡아 둡니다. 마지막이 고른 날입니다. */
  const [picked, setPicked] = useState<readonly CalendarDate[]>([today]);
  const selected = picked.at(-1) ?? today;
  const { data: diaryDates = NO_DATES } = useQuery(diaryDatesOptions(diaries, month, reporter));
  const answers = useQueries({
    queries: picked.map((date) => diariesOnOptions(diaries, date, reporter)),
  });
  const isFull = diaryWriteEntryOf(answers.at(-1)?.data?.length ?? 0) === 'full';
  const date = formatDate(language, 'MMMd', partsOfDate(selected));
  return (
    <MonthDatePicker
      {...{ month, selected, today, diaryDates }}
      onSelect={(next) => {
        setPicked((before) => [...before.filter((other) => other !== next), next]);
      }}
      onMonthChange={setMonth}
      confirm={{
        label: isFull
          ? messages.diaryListPickDateConfirmFull
          : messages.diaryListPickDateConfirm({ date }),
        onPress: isFull
          ? undefined
          : () => {
              onPick(selected);
            },
        slotId: 'diary-list.pick-date.confirm',
      }}
    />
  );
}
