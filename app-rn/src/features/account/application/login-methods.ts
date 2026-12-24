import { type QueryClient, queryOptions } from '@tanstack/react-query';

import type { AccountLinkRepository } from '../data/account-link-repository';

import { AppError, ProblemError } from '@/core/api/app-error';
import { type CrashReporter, reportError } from '@/core/platform/crash-reporter';
import type { SocialProvider } from '@/design/components/action/social-providers';
import type { Authenticate } from '@/features/auth/application/provider-authenticator';
import { AppleWebFailed } from '@/features/auth/model/apple-web-return';
import { SocialSignInCancelled } from '@/features/auth/model/social-sdks';

/** 붙이기의 결과. `inUse`는 그 인증 수단이 다른 계정에 연결돼 있는 것입니다. */
export type LinkOutcome = 'done' | 'inUse' | 'failed';

const inUseCodes: ReadonlySet<string> = new Set(['auth.identity_in_use', 'auth.provider_taken']);

export type LoginMethods = ReturnType<typeof createLoginMethods>;

/**
 * 로그인 수단 붙이기와 떼기(A84, D85 ③). 제공자 쪽의 허가는 취소하지 않습니다(D95).
 *
 * 화면이 닫혀도 시작한 것은 끝맺습니다. 한 번에 하나만 하는 것은 화면이 맡습니다.
 */
export function createLoginMethods(options: {
  links: AccountLinkRepository;
  authenticate: Authenticate;
  client: QueryClient;
  reporter: CrashReporter;
}) {
  const { links, authenticate, client, reporter } = options;
  /** 붙인 순서의 제공자. */
  const linked = queryOptions({ queryKey: ['login-methods'], queryFn: links.methods });

  /** SDK 예외처럼 통신 밖의 실패만 보고합니다(D64). */
  function report(error: unknown): void {
    const isExpected =
      error instanceof AppError ||
      error instanceof SocialSignInCancelled ||
      error instanceof AppleWebFailed;
    if (!isExpected) reportError(reporter, error);
  }

  return {
    linked,

    async link(provider: SocialProvider): Promise<LinkOutcome> {
      try {
        client.setQueryData(linked.queryKey, await links.link(await authenticate(provider)));
        return 'done';
      } catch (error) {
        report(error);
        return error instanceof ProblemError && inUseCodes.has(error.code) ? 'inUse' : 'failed';
      }
    },

    /** 뗐으면 true. 다른 기기에서 이미 뗐어도 목록을 다시 읽고 true입니다. */
    async unlink(provider: SocialProvider): Promise<boolean> {
      try {
        await links.unlink(provider).catch((error: unknown) => {
          const isGone = error instanceof ProblemError && error.code === 'auth.identity_not_found';
          if (!isGone) throw error;
        });
        client.setQueryData(linked.queryKey, await links.methods());
        return true;
      } catch (error) {
        report(error);
        return false;
      }
    },
  };
}
