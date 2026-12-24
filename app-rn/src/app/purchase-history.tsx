import { useQuery } from '@tanstack/react-query';

import { FALLBACK_TIMEZONE } from '@/core/clock/timezone';
import { useMessages } from '@/core/l10n/messages-context';
import { InnerPage } from '@/design/components/frame/inner-page';
import { PurchaseHistoryBody } from '@/features/purchase/presentation/purchase-history-body';
import { useAppServices } from '@/shell/app-services-context';
import { useOpenScreen } from '@/shell/use-open-screen';

export default function PurchaseHistoryRoute() {
  const { purchaseHistoryBarTitle } = useMessages();
  const { purchasing, device } = useAppServices();
  const openScreen = useOpenScreen();
  const history = useQuery(purchasing.history);
  return (
    <InnerPage screenId="purchase-history" title={purchaseHistoryBarTitle}>
      <PurchaseHistoryBody
        history={history}
        timezone={device.timezone() ?? FALLBACK_TIMEZONE}
        onReload={history.refetch}
        onOpenContact={() => {
          openScreen('contact');
        }}
      />
    </InnerPage>
  );
}
