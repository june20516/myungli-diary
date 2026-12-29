import { useEffect } from 'react';

import { useWallTime } from '@/core/clock/clock-context';
import { useSchedulesOn } from '@/features/schedule/application/schedule-queries';
import { summarizeToday } from '@/features/schedule/model/day-schedules';
import { todayDictionaryGapsOf } from '@/features/today/presentation/today-display';
import { TodayScreen } from '@/features/today/presentation/today-screen';
import { AccountScreen } from '@/shell/account-screen';
import type { AccountServices } from '@/shell/account-services';
import { useAppServices } from '@/shell/app-services-context';
import { UpdateRecommendPrompt } from '@/shell/entry/update-recommend-prompt';
import { useTodayExits } from '@/shell/use-today-exits';
import { useTodayState } from '@/shell/use-today-state';

export default function TodayRoute() {
  return (
    <>
      <UpdateRecommendPrompt />
      <AccountScreen>{(account) => <Today account={account} />}</AccountScreen>
    </>
  );
}

function Today({ account }: { account: AccountServices }) {
  const { reportDictionaryGaps } = useAppServices();
  const { today, schedules } = account;
  const { date, state, requests, retry } = useTodayState(account);
  const now = useWallTime();
  const { data: todaySchedules = [] } = useSchedulesOn(schedules, date);

  const daily = requests.daily.data?.response;
  const names = requests.names.data;
  useEffect(() => {
    if (daily && names) reportDictionaryGaps(todayDictionaryGapsOf(daily, names));
  }, [daily, names, reportDictionaryGaps]);

  return (
    <TodayScreen
      date={date}
      state={state}
      onRetry={retry}
      reactions={today.reactions}
      schedule={summarizeToday(todaySchedules, now)}
      exits={useTodayExits(account)}
    />
  );
}
