import { useEffect, useEffectEvent, useState } from 'react';
import { useStore } from 'zustand';

import { appErrorOf } from '@/core/api/app-error';
import { useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { useToast } from '@/design/components/feedback/toast';
import { InnerPage } from '@/design/components/frame/inner-page';
import { OnboardCallForm } from '@/features/onboarding/presentation/onboard-call-form';
import { useOnboardingFlow } from '@/shell/use-onboarding-flow';
import { useStepEdit } from '@/shell/use-step-edit';

export default function OnboardCallRoute() {
  const { onboardCallBarTitle } = useMessages();
  const flow = useOnboardingFlow();
  const { input, completer, draft, isLoading, stepCount } = flow;
  const isResuming = useResumedSave(flow);
  const rejection = useStore(completer.rejection);

  async function next(honorific: string): Promise<void> {
    await input.update({ honorific });
    // 앞서 저장하지 못한 입력이 이미 다 있으면 다시 묻지 않고 저장합니다.
    if (flow.needsProfile() && (await completer.isReady())) await flow.saveProfile();
    else flow.openScreen('onboard-birth');
  }
  const edit = useStepEdit('onboard-call');
  return (
    <InnerPage screenId="onboard-call" title={onboardCallBarTitle}>
      {edit && <OnboardCallForm {...edit} />}
      {!edit && !isLoading && !isResuming && (
        <OnboardCallForm
          initial={draft?.honorific ?? null}
          stepCount={stepCount}
          onSubmit={next}
          rejection={rejection}
          onRejectionSeen={() => {
            completer.rejection.setState(null, true);
          }}
        />
      )}
    </InnerPage>
  );
}

/**
 * 입력을 다 받고 프로필을 저장하기 전에 앱이 꺼졌으면, 열 때 이어서 저장합니다. 저장하는 동안 true이고 질문을 그리지
 * 않습니다. 앞서 거절된 입력이면 저장하지 않습니다.
 */
function useResumedSave({
  completer,
  needsProfile,
  saveProfile,
}: ReturnType<typeof useOnboardingFlow>): boolean {
  const messages = useMessages();
  const showToast = useToast();
  const [isResuming, setIsResuming] = useState(
    () => needsProfile() && completer.rejection.getState() === null,
  );
  const resume = useEffectEvent(async () => {
    if (!isResuming) return;
    try {
      if (await completer.isReady()) await saveProfile();
    } catch (error) {
      showToast(errorMessage(messages, appErrorOf(error)));
    } finally {
      setIsResuming(false);
    }
  });
  useEffect(() => {
    void resume();
  }, []);
  return isResuming;
}
