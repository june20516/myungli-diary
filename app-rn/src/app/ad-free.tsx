import { useQuery } from '@tanstack/react-query';
import { useStore } from 'zustand';

import { useMessages } from '@/core/l10n/messages-context';
import { InnerPage } from '@/design/components/frame/inner-page';
import { AdFreeBody } from '@/features/purchase/presentation/ad-free-body';
import { AccountScreen } from '@/shell/account-screen';
import type { AccountServices } from '@/shell/account-services';
import { useAppServices } from '@/shell/app-services-context';
import { useAdFreeUntil } from '@/shell/use-ad-free-until';
import { useOpenScreen } from '@/shell/use-open-screen';

export default function AdFreeRoute() {
  const { adFreeBarTitle } = useMessages();
  return (
    <InnerPage screenId="ad-free" title={adFreeBarTitle}>
      <AccountScreen>{(account) => <AdFree account={account} />}</AccountScreen>
    </InnerPage>
  );
}

function AdFree({ account }: { account: AccountServices }) {
  const { purchasing } = useAppServices();
  const openScreen = useOpenScreen();
  const product = useQuery(purchasing.adFreeProduct);
  return (
    <AdFreeBody
      product={product}
      until={useAdFreeUntil(account)}
      isBuying={useStore(purchasing.isBuying)}
      onBuy={purchasing.buy}
      onReload={product.refetch}
      onOpenHistory={() => {
        openScreen('purchase-history');
      }}
      onOpenLegal={() => {
        openScreen('legal');
      }}
    />
  );
}
