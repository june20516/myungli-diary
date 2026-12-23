import {
  AppError,
  OfflineError,
  ProblemError,
  TimeoutError,
  UnexpectedError,
} from '@/core/api/app-error';
import { type ApiClient, dataOf } from '@/core/api/client';
import { type CrashReporter, reportError } from '@/core/platform/crash-reporter';
import { SECURE_KEYS, type SecureStore } from '@/core/storage/secure-store';

const KEY = SECURE_KEYS.pendingRevocations;

/** 남겨 둘 토큰의 최대 수. 넘으면 오래된 것부터 버립니다. 버린 토큰은 server에서 만료로 끝납니다. */
export const MAX_PENDING = 5;

/** 다시 보내면 나아질 수 있는 server 상태. */
const retryableStatuses: ReadonlySet<number | undefined> = new Set([500, 502, 503, 504]);

export type PendingRevocations = ReturnType<typeof createPendingRevocations>;

/**
 * 로그아웃할 때 server에서 끝내지 못한 세션을 남겨 두고 다음 실행 때 먼저 끝냅니다(D157 ④). 그사이 이전 계정의
 * 알림이 오는 틈을 줄입니다.
 *
 * `logout`은 요청한 계정의 토큰만 폐기하므로, 남긴 토큰으로 새 토큰 쌍을 받아 그 쌍으로 끝냅니다. 지금 로그인한
 * 계정의 토큰과 섞이지 않게 세션 없는 client로 보냅니다.
 */
export function createPendingRevocations(options: {
  secureStore: SecureStore;
  apiWithoutSession: ApiClient;
  reporter: CrashReporter;
}) {
  const { secureStore, apiWithoutSession: api, reporter } = options;
  let revoking: Promise<void> | null = null;

  async function read(): Promise<string[]> {
    const saved: unknown = JSON.parse((await secureStore.read(KEY)) ?? '[]');
    return Array.isArray(saved) ? saved.filter((token) => typeof token === 'string') : [];
  }

  const write = (tokens: readonly string[]): Promise<void> =>
    tokens.length === 0
      ? secureStore.delete(KEY)
      : secureStore.write(KEY, JSON.stringify(tokens.slice(-MAX_PENDING)));

  /** 다시 시도해야 하면 남길 토큰, 끝났으면 null입니다. */
  async function revoke(token: string): Promise<string | null> {
    let current = token;
    try {
      const pair = await dataOf(api.POST('/v1/auth/refresh', { body: { refreshToken: token } }));
      // 앞 토큰은 이제 쓸 수 없으므로, 다시 시도할 때는 새 토큰을 씁니다.
      current = pair.refreshToken;
      await api.POST('/v1/auth/logout', {
        body: { refreshToken: current },
        headers: { Authorization: `Bearer ${pair.accessToken}` },
      });
      return null;
    } catch (error) {
      return isRetryable(error) ? current : null;
    }
  }

  async function revokeEach(): Promise<void> {
    try {
      const tokens = await read();
      if (tokens.length === 0) return;
      const left: string[] = [];
      for (const token of tokens) {
        const remaining = await revoke(token);
        if (remaining !== null) left.push(remaining);
      }
      await write(left);
    } catch (error) {
      reportError(reporter, error);
    }
  }

  return {
    /** `refreshToken`을 끝내지 못한 까닭이 다시 해 볼 만한 것이면 남깁니다. 던지지 않습니다. */
    keepIfRetryable: async (refreshToken: string, reason: unknown): Promise<void> => {
      if (!isRetryable(reason)) return;
      try {
        const tokens = await read();
        if (!tokens.includes(refreshToken)) await write([...tokens, refreshToken]);
      } catch (error) {
        reportError(reporter, error);
      }
    },

    /** 남은 세션을 모두 끝냅니다. 던지지 않고, 하는 중이면 그것을 기다립니다. */
    revokeAll: (): Promise<void> => {
      revoking ??= revokeEach().finally(() => {
        revoking = null;
      });
      return revoking;
    },
  };
}

function isRetryable(error: unknown): boolean {
  if (!(error instanceof AppError)) return false;
  if (error instanceof ProblemError || error instanceof UnexpectedError) {
    return retryableStatuses.has(error.status);
  }
  return error instanceof OfflineError || error instanceof TimeoutError;
}
