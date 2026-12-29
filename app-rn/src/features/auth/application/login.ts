import { createStore } from 'zustand/vanilla';

import type { AuthRepository } from '../data/auth-repository';
import { AppleWebFailed } from '../model/apple-web-return';
import { SocialSignInCancelled } from '../model/social-sdks';

import type { Authenticate } from './provider-authenticator';

import { AppError, UnexpectedError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import type { TokenStore } from '@/core/api/token-store';
import { type CrashReporter, reportError } from '@/core/platform/crash-reporter';
import type { SocialProvider } from '@/design/components/action/social-providers';
import type { OnboardingCompleter } from '@/features/onboarding/application/onboarding-completer';
import type { OnboardingInput } from '@/features/onboarding/application/onboarding-input';
import { isEmptyDraft } from '@/features/onboarding/model/onboarding-draft';

type Schemas = components['schemas'];

/** 로그인하지 못한 이유. 화면이 안내합니다. */
export type LoginFailure = SocialSignInCancelled | AppleWebFailed | AppError;

export type Login = ReturnType<typeof createLogin>;

/**
 * 소셜 로그인. 토큰을 저장하고 진입 갈래를 다시 계산합니다. 화면 이동은 갈래가 정합니다.
 *
 * 화면이 닫혀도 시작한 로그인은 끝맺습니다.
 */
export function createLogin(options: {
  authenticate: Authenticate;
  auth: Pick<AuthRepository, 'login' | 'me' | 'revoke'>;
  tokens: Pick<TokenStore, 'refreshToken' | 'save'>;
  input: Pick<OnboardingInput, 'load' | 'clear'>;
  completer: Pick<OnboardingCompleter, 'isReady' | 'completeIfReady'>;
  /** 끝내지 못한 앞 세션을 다음 실행 때 다시 끝내게 남깁니다(D157 ④). 던지지 않습니다. */
  onRevokeFailed: (refreshToken: string, reason: unknown) => Promise<void>;
  /** 진입을 다시 계산합니다. */
  refreshEntry: () => Promise<AppError | null>;
  /** 마지막 진입 계산이 받은 내 정보. */
  currentMe: () => Schemas['Me'] | null;
  reporter: CrashReporter;
}) {
  const { authenticate, auth, tokens, input, completer, onRevokeFailed } = options;
  const { refreshEntry, currentMe, reporter } = options;
  /** 받아 둔 입력을 프로필로 저장하고 있을 수 있는 로그인의 수. */
  const completing = createStore<number>(() => 0);

  async function hasInput(): Promise<boolean> {
    try {
      return !isEmptyDraft(await input.load());
    } catch {
      return false;
    }
  }

  /** 앞선 로그인이 진입 계산에서 멈췄으면 그 세션이 남아 있습니다. 새 토큰이 덮어쓰기 전에 폐기합니다. */
  async function revokePreviousSession(): Promise<void> {
    // 읽지 못한 토큰은 server에서 만료로 끝나므로 로그인을 이어 갑니다.
    const refreshToken = await tokens.refreshToken().catch(() => null);
    if (refreshToken === null) return;
    await auth.revoke(refreshToken).catch((error: unknown) => onRevokeFailed(refreshToken, error));
  }

  /** 입력이 남았는데 이미 프로필이 있는 계정인지. 확인하지 못하면 입력을 남깁니다. */
  async function hasUnusableInput({ isNewAccount }: Schemas['LoginResponse']): Promise<boolean> {
    if (isNewAccount || !(await hasInput())) return false;
    try {
      return (await auth.me()).hasProfile;
    } catch {
      return false;
    }
  }

  /** 지우지 못해도 로그인은 끝냅니다. 남은 입력은 진입 계산이나 로그아웃 때 다시 지웁니다. */
  async function discardInput(): Promise<void> {
    try {
      await input.clear();
    } catch (error) {
      reportError(reporter, error);
    }
  }

  async function refreshOrThrow(): Promise<void> {
    const error = await refreshEntry();
    if (error) throw error;
  }

  /** 동의했고 프로필이 없는 계정이면 받아 둔 입력을 저장합니다(D90 ③). 동의가 필요하면 동의 화면이 저장합니다. */
  async function enter(): Promise<void> {
    await refreshOrThrow();
    const me = currentMe();
    if (!me || me.consentRequired || me.hasProfile || !(await completer.isReady())) return;
    if (!(await completer.completeIfReady())) await refreshOrThrow();
  }

  /** 진입 계산이 `profileRequired`를 알려도 저장이 끝날 때까지 로그인 화면에 머물게 합니다(A79). */
  async function enterHeld(): Promise<void> {
    completing.setState((count) => count + 1, true);
    try {
      await enter();
    } finally {
      completing.setState((count) => count - 1, true);
    }
  }

  async function run(provider: SocialProvider, notifyDiscard: () => Promise<void>): Promise<void> {
    const response = await auth.login(await authenticate(provider));
    await revokePreviousSession();
    await tokens.save(response.tokens);
    if (await hasUnusableInput(response)) {
      await notifyDiscard();
      await discardInput();
    }
    const canSaveProfile = !response.consentRequired && (await hasInput());
    await (canSaveProfile ? enterHeld() : enter());
  }

  return {
    completing,

    /**
     * 로그인합니다. 성공하면 null, 아니면 이유를 돌려줍니다.
     * `notifyDiscard`는 프로필이 있는 계정이라 받아 둔 입력을 쓰지 않는다고 알리고, 닫히면 끝납니다.
     */
    async signIn(
      provider: SocialProvider,
      notifyDiscard: () => Promise<void>,
    ): Promise<LoginFailure | null> {
      try {
        await run(provider, notifyDiscard);
        return null;
      } catch (error) {
        if (
          error instanceof SocialSignInCancelled ||
          error instanceof AppleWebFailed ||
          error instanceof AppError
        ) {
          return error;
        }
        reportError(reporter, error);
        return new UnexpectedError(error);
      }
    },
  };
}
