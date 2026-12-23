import { useEffect, useEffectEvent, useState } from 'react';

import { type StepProps, useStepFrame } from './step-form';

import { type AppError, ProblemError } from '@/core/api/app-error';
import { fieldProblemAt, honorificMaxLength, PROFILE_POINTERS } from '@/core/api/field-problems';
import type { Messages } from '@/core/l10n/messages';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { errorMessage, problemMessage } from '@/core/l10n/problem-messages';
import { useToast } from '@/design/components/feedback/toast';
import { useSubmit } from '@/design/components/feedback/use-submit';
import { InputStep } from '@/design/components/input/input-step';
import { TextField } from '@/design/components/input/text-field';

/** 첫 단계: 앱이 사용자를 부를 말(D36). */
export function OnboardCallForm({
  initial,
  stepCount,
  onSubmit,
  rejection = null,
  onRejectionSeen,
}: StepProps<string> & {
  /** 프로필을 저장하다 받은 입력 오류. 호칭의 오류는 칸 아래에, 그 밖은 토스트로 알립니다. */
  rejection?: ProblemError | null;
  /** 토스트로 알렸거나 호칭을 고쳤을 때. */
  onRejectionSeen?: () => void;
}) {
  const messages = useMessages();
  const language = useLanguage();
  const [text, setText] = useState(initial ?? '');
  const { progress, actionLabel } = useStepFrame(1, stepCount);
  const { isSubmitting, submit } = useSubmit();
  const honorificError = rejection && isHonorificProblem(rejection) ? rejection : null;
  useRejectionToast(honorificError ? null : rejection, onRejectionSeen);

  const honorific = text.trim();
  const canSubmit = honorific !== '' && !honorificError;
  const next = () => {
    if (canSubmit) void submit(() => onSubmit(honorific));
  };
  return (
    <InputStep
      screenId="onboard-call"
      progress={progress}
      question={messages.onboardCallQuestionHead}
      help={messages.onboardCallNoteBody}
      helpSlotId="onboard-call.note.body"
      error={honorificError ? honorificMessage(messages, honorificError) : undefined}
      action={{
        label: actionLabel,
        onPress: canSubmit ? next : undefined,
        isLoading: isSubmitting,
      }}
    >
      <TextField
        label={messages.onboardCallInputLabel}
        placeholder={messages.onboardCallInputHint}
        slotId="onboard-call.input.hint"
        value={text}
        onChangeText={(changed) => {
          setText(changed);
          if (honorificError && changed !== text) onRejectionSeen?.();
        }}
        maxLength={honorificMaxLength(language)}
        hasError={honorificError !== null}
        onSubmit={next}
      />
    </InputStep>
  );
}

const isHonorificProblem = (error: AppError): boolean =>
  fieldProblemAt(error, PROFILE_POINTERS.honorific) !== undefined ||
  (error instanceof ProblemError && error.code.startsWith('name.'));

/** 필드 오류의 문구가 있으면 그것을, 없으면 전체 오류의 문구를 씁니다. */
function honorificMessage(messages: Messages, error: AppError): string {
  const field = fieldProblemAt(error, PROFILE_POINTERS.honorific);
  return (field && problemMessage(messages, field.code)) ?? errorMessage(messages, error);
}

function useRejectionToast(rejection: AppError | null, onSeen: (() => void) | undefined): void {
  const messages = useMessages();
  const showToast = useToast();
  const announce = useEffectEvent((error: AppError) => {
    showToast(errorMessage(messages, error));
    onSeen?.();
  });
  useEffect(() => {
    if (rejection) announce(rejection);
  }, [rejection]);
}
