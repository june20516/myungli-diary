import { useMessages } from '@/core/l10n/messages-context';
import { licenses } from '@/core/licenses/licenses';
import { LICENSE_PATH } from '@/core/navigation/license-paths';
import { PageFrame } from '@/design/components/frame/inner-page';
import { LicenseList } from '@/features/me/presentation/license-list';
import { useOpenScreen } from '@/shell/use-open-screen';

export default function LicensesRoute() {
  const { legalLicensesLabel } = useMessages();
  const openScreen = useOpenScreen();
  return (
    <PageFrame testID="licenses" title={legalLicensesLabel}>
      <LicenseList
        licenses={licenses}
        onOpen={({ name }) => {
          openScreen('legal', `${LICENSE_PATH}?name=${encodeURIComponent(name)}`);
        }}
      />
    </PageFrame>
  );
}
