import { useState } from 'react';

import { type StepProps, useStepFrame } from './step-form';

import type { components } from '@/core/api/gen/schema';
import { useMessages } from '@/core/l10n/messages-context';
import { useSubmit } from '@/design/components/feedback/use-submit';
import { InputStep } from '@/design/components/input/input-step';
import { Segmented } from '@/design/components/input/segmented';

type Gender = components['schemas']['Birth']['gender'];

/** 넷째 단계: 대운의 방향을 계산하는 데 쓰는 성별(D18). */
export function OnboardGenderForm({ initial, stepCount, onSubmit }: StepProps<Gender>) {
  const messages = useMessages();
  const [gender, setGender] = useState(initial);
  const { progress, actionLabel } = useStepFrame(4, stepCount);
  const { isSubmitting, submit } = useSubmit();
  return (
    <InputStep
      screenId="onboard-gender"
      progress={progress}
      question={messages.onboardGenderQuestionHead}
      help={messages.onboardGenderWhyBody}
      helpSlotId="onboard-gender.why.body"
      action={{
        label: actionLabel,
        onPress: gender ? () => void submit(() => onSubmit(gender)) : undefined,
        isLoading: isSubmitting,
      }}
    >
      <Segmented
        label={messages.onboardGenderQuestionHead}
        items={[
          { value: 'female', label: messages.genderFemale },
          { value: 'male', label: messages.genderMale },
        ]}
        selected={gender}
        onChange={isSubmitting ? undefined : setGender}
      />
    </InputStep>
  );
}
