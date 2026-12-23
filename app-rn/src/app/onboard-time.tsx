import { useMessages } from '@/core/l10n/messages-context';
import { InnerPage } from '@/design/components/frame/inner-page';
import { birthDateOf } from '@/features/onboarding/model/onboarding-draft';
import { OnboardTimeForm } from '@/features/onboarding/presentation/onboard-time-form';
import { useOnboardingFlow } from '@/shell/use-onboarding-flow';
import { useStepEdit } from '@/shell/use-step-edit';

export default function OnboardTimeRoute() {
  const { onboardTimeBarTitle } = useMessages();
  const { input, checks, draft, isLoading, isKoreaRegion, stepCount, openScreen } =
    useOnboardingFlow();
  const edit = useStepEdit('onboard-time');
  return (
    <InnerPage screenId="onboard-time" title={onboardTimeBarTitle}>
      {edit && (
        <OnboardTimeForm
          {...edit}
          birthDate={edit.birthDate ?? null}
          {...{ checks, isKoreaRegion }}
        />
      )}
      {!edit && !isLoading && (
        <OnboardTimeForm
          initial={draft?.time ?? null}
          stepCount={stepCount}
          onSubmit={async (time) => {
            await input.update({ time });
            openScreen('onboard-gender');
          }}
          checks={checks}
          birthDate={draft && birthDateOf(draft)}
          isKoreaRegion={isKoreaRegion}
        />
      )}
    </InnerPage>
  );
}
