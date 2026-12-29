import { useStore } from 'zustand';

import { ForceUpdateScreen } from '@/features/onboarding/presentation/force-update-screen';
import { useAppServices } from '@/shell/app-services-context';
import { needsUpdateToConsent } from '@/shell/entry/compute-entry';

export default function ForceUpdateRoute() {
  const { entry } = useAppServices();
  const me = useStore(entry.store, ({ snapshot }) => snapshot?.me);
  return <ForceUpdateScreen isForConsent={me ? needsUpdateToConsent(me) : false} />;
}
