import { type AppError, OfflineError, ProblemError, TimeoutError } from '../api/app-error';

import type { Messages } from './messages';

/**
 * problem `code`의 문구 키. `error` 뒤에 code를 lowerCamelCase로 붙입니다.
 * 예: `auth.exchange_invalid` → `errorAuthExchangeInvalid`
 */
export function problemMessageKey(code: string): string {
  const words = code.split(/[._]/).filter((word) => word !== '');
  return `error${words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join('')}`;
}

/**
 * problem `code`의 사용자 문구. 이 앱이 모르는 code이거나 사용자에게 보이지 않는 code면 undefined입니다.
 * 보일 수 있는 code에 모두 문구가 있는지는 `test/contract/problem-codes.contract.test.ts`가 확인합니다.
 */
export function problemMessage(messages: Messages, code: string): string | undefined {
  const message = messages[problemMessageKey(code) as keyof Messages] as unknown;
  return typeof message === 'string' ? message : undefined;
}

/** 통신 실패를 사용자에게 보일 문구로 바꿉니다. 모르는 code는 status 대역의 문구입니다. */
export function errorMessage(messages: Messages, error: AppError): string {
  if (error instanceof OfflineError) return messages.errorOffline;
  if (error instanceof TimeoutError) return messages.errorTimeout;
  if (error instanceof ProblemError) {
    return problemMessage(messages, error.code) ?? statusMessage(messages, error.status);
  }
  return messages.errorUnexpected;
}

function statusMessage(messages: Messages, status: number): string {
  if (status >= 500) return messages.errorServer;
  if (status >= 400) return messages.errorClient;
  return messages.errorUnexpected;
}
