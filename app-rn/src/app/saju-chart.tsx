import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';

import { partsOfDate } from '@/core/clock/calendar-date';
import { useToday } from '@/core/clock/clock-context';
import { isLuckTabQuery } from '@/core/ia/dated-path';
import { SajuChartScreen, type SajuChartTab } from '@/features/me/presentation/saju-chart-screen';
import { profileOptions } from '@/features/profile/application/profile-queries';
import { AccountScreen } from '@/shell/account-screen';
import type { AccountServices } from '@/shell/account-services';
import { useDepthSheets } from '@/shell/use-depth-sheets';
import { useGlossary } from '@/shell/use-diary-days';

export default function SajuChartRoute() {
  const { tab } = useLocalSearchParams<{ tab?: string | string[] }>();
  const initialTab = isLuckTabQuery(tab) ? 'luck' : 'natal';
  return (
    <AccountScreen>
      {(account) => <SajuChart account={account} initialTab={initialTab} />}
    </AccountScreen>
  );
}

function SajuChart({
  account,
  initialTab,
}: {
  account: AccountServices;
  initialTab: SajuChartTab;
}) {
  const { saju, chart, profile } = account;
  const thisYear = partsOfDate(useToday()).year;
  const source = chart.sourceOf(thisYear);
  const state = useQuery(saju.optionsOf(source));
  const { explain, evidence } = useDepthSheets(account);
  return (
    <SajuChartScreen
      {...{ state, thisYear, initialTab, explain }}
      profile={useQuery(profileOptions(profile))}
      names={useGlossary(account)}
      onRetry={() => saju.reload(source)}
      openEvidence={evidence}
    />
  );
}
