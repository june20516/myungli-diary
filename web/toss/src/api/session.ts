// server 토큰(1시간). refresh token이 없어, 만료되면 토스에서 코드를 새로 받아 바꿉니다.

export interface Token {
  readonly accessToken: string;
  /** ISO 8601 */
  readonly expiresAt: string;
}

export interface Session {
  token(): Promise<string>;
  /** server가 401을 줬을 때 버립니다. */
  expire(): void;
}

const EARLY_MS = 60_000;

export function createSession(authCode: () => Promise<string>, exchange: (code: string) => Promise<Token>): Session {
  let current: Promise<Token> | null = null;

  const renew = (): Promise<Token> => {
    const next = authCode().then(exchange);
    current = next;
    // 실패는 남기지 않아 다음 호출이 다시 시도합니다.
    next.catch(() => { if (current === next) current = null; });
    return next;
  };

  return {
    async token() {
      const saved = current;
      const token = await (saved ?? renew());
      if (Date.parse(token.expiresAt) - Date.now() > EARLY_MS) return token.accessToken;
      // 기다리는 동안 다른 호출이 이미 새로 받기 시작했으면 그것을 씁니다.
      return (await (current === saved || current === null ? renew() : current)).accessToken;
    },
    expire() { current = null; },
  };
}
