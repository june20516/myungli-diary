import { useRef, useState } from 'react';

import { useToast } from './toast';

import { type AppError, appErrorOf } from '@/core/api/app-error';
import { useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';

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
