import { useQuery } from '@tanstack/react-query';

import { partsOfDate } from '@/core/clock/calendar-date';
import { useToday } from '@/core/clock/clock-context';
import { luckChartPath } from '@/core/ia/dated-path';
import { MySajuScreen } from '@/features/me/presentation/my-saju-screen';
import { AccountScreen } from '@/shell/account-screen';
import type { AccountServices } from '@/shell/account-services';
import { useAppServices } from '@/shell/app-services-context';
import { useDepthSheets } from '@/shell/use-depth-sheets';
import { useGlossary } from '@/shell/use-diary-days';
import { useOpenScreen } from '@/shell/use-open-screen';

export default function MySajuRoute() {
  return <AccountScreen>{(account) => <MySaju account={account} />}</AccountScreen>;
}

function MySaju({ account }: { account: AccountServices }) {
  const { saju, chart, diaryStats } = account;
  const { reportDictionaryGaps } = useAppServices();
  const thisYear = partsOfDate(useToday()).year;
  const source = chart.sourceOf(thisYear);
  const state = useQuery(saju.optionsOf(source));
  const stats = useQuery(diaryStats);
  const names = useGlossary(account);
  const { explain } = useDepthSheets(account);
  const openScreen = useOpenScreen();
  return (
    <MySajuScreen
      {...{ state, stats, names, thisYear }}
      onRetry={() => saju.reload(source)}
      onRetryStats={stats.refetch}
      onDictionaryGaps={reportDictionaryGaps}
      exits={{
        explain,
        sajuChart: () => {
          openScreen('saju-chart');
        },
        luckChart: () => {
          openScreen('saju-chart', luckChartPath());
        },
        settings: () => {
          openScreen('settings');
        },
      }}
    />
  );
}
