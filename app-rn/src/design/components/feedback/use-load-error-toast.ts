import { useEffect, useEffectEvent, useRef } from 'react';

import { useToast } from './toast';

import { AppError, UnexpectedError } from '@/core/api/app-error';
import { useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';

/** 받지 못할 때마다 이유를 토스트로 알립니다. 같은 오류와, 화면을 열 때 이미 있던 오류는 알리지 않습니다. */
export function useLoadErrorToast(error: Error | null): void {
  const messages = useMessages();
  const showToast = useToast();
  const announced = useRef(error);
  const announce = useEffectEvent((failure: Error) => {
    const appError = failure instanceof AppError ? failure : new UnexpectedError(failure);
    showToast(errorMessage(messages, appError));
  });
  useEffect(() => {
    if (!error || error === announced.current) return;
    announced.current = error;
    announce(error);
  }, [error]);
}
