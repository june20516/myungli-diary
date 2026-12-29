import type { TokenStore } from '@/core/api/token-store';

/**
 * 설정에서 로그아웃합니다(A63). server의 세션부터 끝내 보고, 실패해도 이 기기에서는 반드시 로그아웃합니다. 남은 정리는
 * `cleanOnSignOut`이 합니다.
 */
export function createSignOut(options: {
  tokens: Pick<TokenStore, 'refreshToken' | 'hasSession' | 'signOut'>;
  /** server의 세션을 끝냅니다. */
  revoke: (refreshToken: string) => Promise<void>;
  /** 끝내지 못한 세션을 다음 실행 때 다시 끝내게 남깁니다(D157 ④). 던지지 않습니다. */
  onRevokeFailed: (refreshToken: string, reason: unknown) => Promise<void>;
  /** 로그아웃하는 동안 이 기기를 다시 등록하지 않게 합니다. */
  releaseDevice: () => void;
}): () => Promise<void> {
  const { tokens, revoke, onRevokeFailed, releaseDevice } = options;

  async function revokeSession(): Promise<void> {
    // 읽지 못한 토큰은 server에서 만료로 끝나므로 로그아웃을 이어 갑니다.
    const refreshToken = await tokens.refreshToken().catch(() => null);
    if (refreshToken === null) return;
    await revoke(refreshToken).catch((error: unknown) => onRevokeFailed(refreshToken, error));
  }

  return async () => {
    releaseDevice();
    await revokeSession();
    // 폐기하다가 이미 로그아웃됐으면(refresh 거부) 다시 알리지 않습니다. 읽지 못하면 남은 것으로 봅니다.
    if (await tokens.hasSession().catch(() => true)) await tokens.signOut();
  };
}
