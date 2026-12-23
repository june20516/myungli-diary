import { useStore } from 'zustand';

import { useMessages } from '@/core/l10n/messages-context';
import { GoBackContext } from '@/core/navigation/go-back';
import { InnerPage } from '@/design/components/frame/inner-page';
import { ConsentForm } from '@/features/auth/presentation/consent-form';
import { useAppServices } from '@/shell/app-services-context';
import { useOpenScreen } from '@/shell/use-open-screen';

export default function ConsentRoute() {
  const { consentBarTitle } = useMessages();
  const { entry, agreeToConsents } = useAppServices();
  const documents = useStore(entry.store, ({ snapshot }) => snapshot?.me?.requiredConsents);
  const openScreen = useOpenScreen();
  return (
    // 동의가 필요한 갈래의 첫 화면이라 돌아갈 곳이 없습니다.
    <GoBackContext value={undefined}>
      <InnerPage screenId="consent" title={consentBarTitle}>
        <ConsentForm
          documents={documents ?? []}
          onAgree={agreeToConsents}
          onView={() => {
            openScreen('legal');
          }}
        />
      </InnerPage>
    </GoBackContext>
  );
}
