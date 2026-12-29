import { useMessages } from '@/core/l10n/messages-context';
import { InnerPage } from '@/design/components/frame/inner-page';
import type { City } from '@/design/components/input/city-search';
import { BirthplaceForm } from '@/features/onboarding/presentation/birthplace-form';
import { useOnboardingFlow } from '@/shell/use-onboarding-flow';
import { useStepEdit } from '@/shell/use-step-edit';

export default function BirthplaceRoute() {
  const { birthplaceBarTitle } = useMessages();
  const { input, cities, stepCount, ...flow } = useOnboardingFlow();
  const edit = useStepEdit('birthplace');

  async function next(city: City): Promise<void> {
    await input.update({ city });
    if (flow.needsProfile()) await flow.saveProfile();
    else flow.openScreen('preview');
  }
  return (
    <InnerPage screenId="birthplace" title={birthplaceBarTitle}>
      <BirthplaceForm
        stepCount={edit ? null : stepCount}
        cities={cities}
        onSubmit={edit?.onSubmit ?? next}
        onOpenCalcBasis={() => {
          flow.openScreen('calc-basis');
        }}
      />
    </InnerPage>
  );
}
