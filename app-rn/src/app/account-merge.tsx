import { useState } from 'react';
import { useStore } from 'zustand';

import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { useGoBack } from '@/core/navigation/go-back';
import { providerOrder } from '@/design/components/action/social-providers';
import { InnerPage } from '@/design/components/frame/inner-page';
import { haptics } from '@/design/interaction/haptics';
import { AccountMergeBody } from '@/features/account/presentation/account-merge-body';
import { useAppServices } from '@/shell/app-services-context';
import { useHoldGoingBack } from '@/shell/use-hold-going-back';

export default function AccountMergeRoute() {
  const { accountMergeBarTitle } = useMessages();
  const language = useLanguage();
  const { createMerge, entry } = useAppServices();
  const goBack = useGoBack();
  const [merge] = useState(createMerge);
  const isMerging = useStore(merge.store, (state) => state.step === 'choose' && state.isMerging);
  // 떠나면 되돌릴 수 없는 일의 결과를 놓칩니다.
  const release = useHoldGoingBack(isMerging);

  function finish(): void {
    haptics.light();
    // 다른 갈래로 바뀌었으면 그 갈래의 화면이 이미 열렸습니다.
    if (entry.store.getState().snapshot?.entry !== 'ready') return;
    release();
    goBack?.();
  }

  return (
    <InnerPage screenId="account-merge" title={accountMergeBarTitle} hasBack={!isMerging}>
      <AccountMergeBody merge={merge} providers={providerOrder(language)} onMerged={finish} />
    </InnerPage>
  );
}
