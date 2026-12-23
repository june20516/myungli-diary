import { useRef, useState } from 'react';

import { type AppError, appErrorOf } from '@/core/api/app-error';
import { useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { useToast } from '@/design/components/feedback/toast';

/** 온보딩 입력 화면이 받는 것. 온보딩은 다음 단계로 가고, 정보 수정은 고친 값을 돌려받습니다(A19). */
export interface StepProps<Value> {
  /** 시작할 값. 받은 적이 없으면 null입니다. */
  initial: Value | null;
  /** 온보딩의 전체 단계 수. 정보 수정에서 열었으면 null이라 진행 막대가 없고 버튼이 "저장"입니다. */
  stepCount: number | null;
  /** 값을 담고 다음으로 갑니다. 끝날 때까지 다시 받지 않고, 던지면 이유를 알립니다. */
  onSubmit: (value: Value) => Promise<void>;
}

/** 출생지를 묻는 한국 밖은 다섯, 한국은 네 단계입니다(D29). */
export const stepCountOf = (isKoreaRegion: boolean): number => (isKoreaRegion ? 4 : 5);

/** 진행 막대와 버튼 이름. */
export function useStepFrame(step: number, stepCount: number | null) {
  const { onboardingNext, onboardingSave } = useMessages();
  return stepCount === null
    ? { progress: undefined, actionLabel: onboardingSave }
    : { progress: { step, stepCount }, actionLabel: onboardingNext };
}

/** 동작을 한 번에 하나만 하고, 실패하면 `onError`(없으면 토스트)로 알립니다. */
export function useSubmit(onError?: (error: AppError) => void) {
  const messages = useMessages();
  const showToast = useToast();
  const isRunning = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(action: () => Promise<void>): Promise<void> {
    if (isRunning.current) return;
    isRunning.current = true;
    setIsSubmitting(true);
    try {
      await action();
    } catch (failure) {
      const error = appErrorOf(failure);
      if (onError) onError(error);
      else showToast(errorMessage(messages, error));
    } finally {
      isRunning.current = false;
      setIsSubmitting(false);
    }
  }
  return { isSubmitting, submit };
}
