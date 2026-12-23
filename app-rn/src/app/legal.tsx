import { useMessages } from '@/core/l10n/messages-context';
import { InnerPage } from '@/design/components/frame/inner-page';
import { LegalBody } from '@/features/me/presentation/legal-body';
import { useLegalLinks } from '@/shell/use-legal-links';

export default function LegalRoute() {
  const { legalBarTitle } = useMessages();
  const { links, reload } = useLegalLinks();
  return (
    <InnerPage screenId="legal" title={legalBarTitle}>
      <LegalBody links={links} onReload={reload} />
    </InnerPage>
  );
}
