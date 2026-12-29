import { useLocalSearchParams } from 'expo-router';

import { findLicense } from '@/core/licenses/licenses';
import { PageFrame } from '@/design/components/frame/inner-page';
import { LicenseText } from '@/features/me/presentation/license-text';

export default function LicenseRoute() {
  const { name = '' } = useLocalSearchParams<{ name?: string }>();
  return (
    <PageFrame testID="license" title={name}>
      <LicenseText text={findLicense(name)?.text ?? ''} />
    </PageFrame>
  );
}
