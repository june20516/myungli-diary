import { useMessages } from '@/core/l10n/messages-context';
import { LICENSES_PATH } from '@/core/navigation/license-paths';
import { InnerPage } from '@/design/components/frame/inner-page';
import { LegalBody } from '@/features/me/presentation/legal-body';
import { useLegalLinks } from '@/shell/use-legal-links';
import { useOpenScreen } from '@/shell/use-open-screen';

export default function LegalRoute() {
  const { legalBarTitle } = useMessages();
  const { links, reload } = useLegalLinks();
  const openScreen = useOpenScreen();
  return (
    <InnerPage screenId="legal" title={legalBarTitle}>
      <LegalBody
        links={links}
        onReload={reload}
        onOpenLicenses={() => {
          openScreen('legal', LICENSES_PATH);
        }}
      />
    </InnerPage>
  );
}
