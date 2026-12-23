import { useMessages } from '@/core/l10n/messages-context';
import { InnerPage } from '@/design/components/frame/inner-page';
import { birthDateOf } from '@/features/onboarding/model/onboarding-draft';
import { OnboardBirthForm } from '@/features/onboarding/presentation/onboard-birth-form';
import { useOnboardingFlow } from '@/shell/use-onboarding-flow';

export default function OnboardBirthRoute() {
  const { onboardBirthBarTitle } = useMessages();
  const { input, checks, draft, isLoading, isKoreaRegion, stepCount, openScreen } =
    useOnboardingFlow();
  return (
    <InnerPage screenId="onboard-birth" title={onboardBirthBarTitle}>
      {!isLoading && (
        <OnboardBirthForm
          initial={draft && birthDateOf(draft)}
          stepCount={stepCount}
          onSubmit={async (birthDate) => {
            await input.update(birthDate);
            openScreen('onboard-time');
          }}
          checks={checks}
          isKoreaRegion={isKoreaRegion}
        />
      )}
    </InnerPage>
  );
}
