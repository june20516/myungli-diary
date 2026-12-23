import { useMessages } from '@/core/l10n/messages-context';
import { InnerPage } from '@/design/components/frame/inner-page';
import { BirthplaceForm } from '@/features/onboarding/presentation/birthplace-form';
import { useOnboardingFlow } from '@/shell/use-onboarding-flow';

export default function BirthplaceRoute() {
  const { birthplaceBarTitle } = useMessages();
  const { input, cities, stepCount, ...flow } = useOnboardingFlow();
  return (
    <InnerPage screenId="birthplace" title={birthplaceBarTitle}>
      <BirthplaceForm
        stepCount={stepCount}
        cities={cities}
        onSubmit={async (city) => {
          await input.update({ city });
          if (flow.needsProfile()) await flow.saveProfile();
          else flow.openScreen('preview');
        }}
        onOpenCalcBasis={() => {
          flow.openScreen('calc-basis');
        }}
      />
    </InnerPage>
  );
}
