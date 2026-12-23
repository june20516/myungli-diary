import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useToday, useWallTime } from '@/core/clock/clock-context';
import { useLanguage } from '@/core/l10n/messages-context';
import { failedWithoutValue } from '@/design/components/feedback/screen-state';
import { useShownValue } from '@/design/interaction/shown-value';
import { diariesOnOptions } from '@/features/diary/application/diary-queries';
import { glossaryOptions } from '@/features/glossary/application/glossary-query';
import { useSchedulesOn } from '@/features/schedule/application/schedule-queries';
import { summarizeToday } from '@/features/schedule/model/day-schedules';
import { todayStateOf } from '@/features/today/application/today-content';
import { todayDictionaryGapsOf } from '@/features/today/presentation/today-display';
import { TodayScreen } from '@/features/today/presentation/today-screen';
import { AccountScreen } from '@/shell/account-screen';
import type { AccountServices } from '@/shell/account-services';
import { useAppServices } from '@/shell/app-services-context';
import { UpdateRecommendPrompt } from '@/shell/entry/update-recommend-prompt';
import { useTodayExits } from '@/shell/use-today-exits';

export default function TodayRoute() {
  return (
    <>
      <UpdateRecommendPrompt />
      <AccountScreen>{(account) => <Today account={account} />}</AccountScreen>
    </>
  );
}

function Today({ account }: { account: AccountServices }) {
  const { reporter, reportDictionaryGaps } = useAppServices();
  const { saju, today, glossary, diaries, schedules } = account;
  const date = useToday();
  const source = today.sourceOf(date);
  const written = useQuery(diariesOnOptions(diaries, date, reporter));
  // 일기를 쓰고 돌아온 뒤에 질문 카드의 도장이 찍힙니다.
  const shownDiaries = useShownValue(date, written.data);
  const requests = {
    daily: useQuery(saju.optionsOf(source)),
    names: useQuery(glossaryOptions(glossary, useLanguage())),
    diaries: { ...written, data: shownDiaries },
  };
  const now = useWallTime();
  const { data: todaySchedules = [] } = useSchedulesOn(schedules, date);

  const daily = requests.daily.data?.response;
  const names = requests.names.data;
  useEffect(() => {
    if (daily && names) reportDictionaryGaps(todayDictionaryGapsOf(daily, names));
  }, [daily, names, reportDictionaryGaps]);

  /** 실패한 쪽만 다시 받습니다. */
  const retry = () =>
    Promise.all([
      failedWithoutValue(requests.names) && requests.names.refetch(),
      requests.daily.error && saju.reload(source),
    ]);

  return (
    <TodayScreen
      date={date}
      state={todayStateOf(date, requests)}
      onRetry={retry}
      reactions={today.reactions}
      schedule={summarizeToday(todaySchedules, now)}
      exits={useTodayExits(account)}
    />
  );
}
