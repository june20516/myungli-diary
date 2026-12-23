import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useStore } from 'zustand';

import { useAppServices } from './app-services-context';

import { useGoBack } from '@/core/navigation/go-back';
import type { StepEdit, StepId, StepValues } from '@/features/onboarding/application/step-edits';
import type { StepProps } from '@/features/onboarding/presentation/step-form';

/**
 * 온보딩 입력 화면을 수정 모드(`?mode=edit`, A19)로 열었을 때 폼에 줄 것. 온보딩이면 null입니다. 넘겨받은 것이
 * 없으면(경로로 바로 엶) 빈 값에서 시작해 앞 화면으로 돌아가기만 합니다.
 */
export function useStepEdit<Id extends StepId>(
  id: Id,
): (StepProps<StepValues[Id]> & Pick<StepEdit<Id>, 'birthDate'>) | null {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const account = useStore(useAppServices().account);
  const goBack = useGoBack();
  const [edit] = useState(() => account?.stepEdits.received(id) ?? null);
  if (mode !== 'edit') return null;
  return {
    initial: edit?.initial ?? null,
    ...(edit?.birthDate && { birthDate: edit.birthDate }),
    stepCount: null,
    onSubmit: (value) => {
      if (edit) edit.finish(value);
      else goBack?.();
      return Promise.resolve();
    },
  };
}
