import { ProblemError, UnexpectedError } from '@/core/api/app-error';
import type { ApiClient } from '@/core/api/client';
import type { TokenStore } from '@/core/api/token-store';

/**
 * 계정 삭제(A73). server가 토큰을 모두 폐기하고 기기의 알림도 끄므로, 이 기기에서만 로그아웃합니다. 실패하면 던지고
 * 로그인한 그대로입니다.
 */
export const createAccountDelete =
  ({ api, tokens }: { api: ApiClient; tokens: Pick<TokenStore, 'hasSession' | 'signOut'> }) =>
  async (): Promise<void> => {
    try {
      await api.DELETE('/v1/me');
    } catch (error) {
      if (!isUnauthorized(error)) throw error;
      // 이미 지워진 계정입니다. 토큰을 새로 받지 못해 먼저 로그아웃됐을 수 있습니다.
      if (!(await tokens.hasSession())) return;
    }
    await tokens.signOut();
  };

const isUnauthorized = (error: unknown): boolean =>
  (error instanceof ProblemError || error instanceof UnexpectedError) && error.status === 401;
