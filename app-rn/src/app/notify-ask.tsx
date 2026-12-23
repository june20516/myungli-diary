import { useState } from 'react';

import { useMessages } from '@/core/l10n/messages-context';
import { GoBackContext } from '@/core/navigation/go-back';
import { reportUnlessAppError } from '@/core/platform/crash-reporter';
import { InnerPage } from '@/design/components/frame/inner-page';
import { createNotificationAsker } from '@/features/onboarding/application/notification-asker';
import { NotifyAskForm } from '@/features/onboarding/presentation/notify-ask-form';
import { useAppServices } from '@/shell/app-services-context';

export default function NotifyAskRoute() {
  const { notifyAskBarTitle } = useMessages();
  const { push, thisDevice, entry, reporter } = useAppServices();
  const [asker] = useState(() =>
    createNotificationAsker({ push, thisDevice, refreshEntry: entry.refresh }),
  );

  async function reported(action: Promise<void>): Promise<void> {
    try {
      await action;
    } catch (error) {
      reportUnlessAppError(reporter, error);
      throw error;
    }
  }
  return (
    // 프로필을 저장한 뒤의 첫 화면이라 돌아갈 곳이 없습니다.
    <GoBackContext value={undefined}>
      <InnerPage screenId="notify-ask" title={notifyAskBarTitle}>
        <NotifyAskForm
          onAllow={(time) => reported(asker.allow(time))}
          onSkip={() => reported(asker.skip())}
        />
      </InnerPage>
    </GoBackContext>
  );
}
