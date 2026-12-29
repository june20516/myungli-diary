import { useCallback, useEffect, useState } from 'react';
import { useStore } from 'zustand';

import type { OnboardingDraft } from '../model/onboarding-draft';

import type { OnboardingInput } from './onboarding-input';

export interface DraftState {
  /** 읽기 전이거나 읽지 못했으면 null입니다. */
  readonly draft: OnboardingDraft | null;
  readonly error: Error | null;
  readonly isLoading: boolean;
  readonly reload: () => Promise<void>;
}

/** 온보딩 입력. 앱을 켠 뒤 처음이면 저장한 것을 읽습니다. */
export function useOnboardingDraft(input: Pick<OnboardingInput, 'store' | 'load'>): DraftState {
  const draft = useStore(input.store);
  const [error, setError] = useState<Error | null>(null);
  const reload = useCallback(
    () =>
      input.load().then(
        () => {
          setError(null);
        },
        (failure: unknown) => {
          setError(failure instanceof Error ? failure : new Error('읽지 못함'));
        },
      ),
    [input],
  );
  useEffect(() => {
    void reload();
  }, [reload]);
  return { draft, error, isLoading: draft === null && error === null, reload };
}
