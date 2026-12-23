import { useRouter } from 'expo-router';

import { useAppServices } from './app-services-context';
import { useAppLocale } from './use-app-locale';
import { useOpenScreen } from './use-open-screen';

import { pathOf } from '@/core/ia/ia';
import { OnboardingInputRejected } from '@/features/onboarding/application/onboarding-completer';
import { useOnboardingDraft } from '@/features/onboarding/application/use-onboarding-draft';
import { stepCountOf } from '@/features/onboarding/presentation/step-form';

/** 온보딩 첫 단계로 돌아갑니다. 앞 화면은 남기고, 쌓은 적이 없으면 지금 화면을 바꿉니다. 입력은 남아 있습니다. */
export function useReturnToOnboardCall(): () => void {
  const router = useRouter();
  return () => {
    router.dismissTo(pathOf('onboard-call'));
  };
}

/** 온보딩 입력 단계가 함께 쓰는 것: 받아 둔 입력, 단계 수, 다음으로 가기. */
export function useOnboardingFlow() {
  const { onboarding, entry } = useAppServices();
  const { isKoreaRegion } = useAppLocale();
  const { draft, isLoading } = useOnboardingDraft(onboarding.input);
  const openScreen = useOpenScreen();
  const returnToCall = useReturnToOnboardCall();

  /** 프로필을 저장합니다. 이동은 진입 갈래가 정하고, 입력 오류면 첫 단계로 돌아가 이유를 보입니다. */
  async function saveProfile(): Promise<void> {
    try {
      await onboarding.completer.complete();
    } catch (error) {
      if (!(error instanceof OnboardingInputRejected)) throw error;
      returnToCall();
      onboarding.completer.rejection.setState(error.reason, true);
    }
  }

  return {
    ...onboarding,
    draft,
    isLoading,
    isKoreaRegion,
    stepCount: stepCountOf(isKoreaRegion),
    openScreen,
    saveProfile,
    /** 로그인했지만 프로필이 없는 계정인지. 미리보기 대신 프로필을 저장해 마무리합니다(D68). */
    needsProfile: () => entry.store.getState().snapshot?.entry === 'profileRequired',
  };
}
