import type { EntryController } from './entry/entry-controller';
import type { PendingRevocations } from './entry/pending-revocations';
import type { createOnboardingServices } from './onboarding-services';

import type { AppApi } from '@/core/api/client';
import type { TokenStore } from '@/core/api/token-store';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import { createConsentAgreement } from '@/features/auth/application/consent-agreement';
import { createLogin } from '@/features/auth/application/login';
import { createProviderAuthenticator } from '@/features/auth/application/provider-authenticator';
import { createAuthRepository } from '@/features/auth/data/auth-repository';
import type { SocialSdks } from '@/features/auth/model/social-sdks';

/** 로그인과 필수 동의 화면이 쓰는 것. */
export function createAuthServices(
  options: Pick<AppApi, 'api' | 'apiWithoutRecovery'> & {
    sdks: SocialSdks;
    platform: 'ios' | 'android';
    tokens: TokenStore;
    reporter: CrashReporter;
    onboarding: ReturnType<typeof createOnboardingServices>;
    entry: EntryController;
    onRevokeFailed: PendingRevocations['keepIfRetryable'];
  },
) {
  const { sdks, platform, tokens, reporter, onboarding, entry, onRevokeFailed } = options;
  const auth = createAuthRepository(options);
  const shared = {
    auth,
    completer: onboarding.completer,
    refreshEntry: entry.refresh,
    currentMe: () => entry.store.getState().snapshot?.me ?? null,
  };
  const authenticate = createProviderAuthenticator(sdks, platform);
  return {
    /** 제공자 창을 띄워 로그인 증명을 받습니다. */
    authenticate,
    login: createLogin({
      ...{ ...shared, authenticate, tokens, reporter, onRevokeFailed },
      input: onboarding.input,
    }),
    agreeToConsents: createConsentAgreement(shared),
    logout: (refreshToken: string) => auth.logout(refreshToken),
  };
}
