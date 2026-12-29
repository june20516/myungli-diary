import { useMessages } from '@/core/l10n/messages-context';
import { InnerPage } from '@/design/components/frame/inner-page';
import { OnboardGenderForm } from '@/features/onboarding/presentation/onboard-gender-form';
import { useOnboardingFlow } from '@/shell/use-onboarding-flow';
import { useStepEdit } from '@/shell/use-step-edit';

export default function OnboardGenderRoute() {
  const { onboardGenderBarTitle } = useMessages();
  const { input, draft, isLoading, isKoreaRegion, stepCount, ...flow } = useOnboardingFlow();
  const edit = useStepEdit('onboard-gender');
  return (
    <InnerPage screenId="onboard-gender" title={onboardGenderBarTitle}>
      {edit && <OnboardGenderForm {...edit} />}
      {!edit && !isLoading && (
        <OnboardGenderForm
          initial={draft?.gender ?? null}
          stepCount={stepCount}
          onSubmit={async (gender) => {
            await input.update({ gender });
            if (!isKoreaRegion) flow.openScreen('birthplace');
            else if (flow.needsProfile()) await flow.saveProfile();
            else flow.openScreen('preview');
          }}
        />
      )}
    </InnerPage>
  );
}
