import { createStore } from 'zustand/vanilla';

import { birthOf, isDraftComplete } from '../model/onboarding-draft';

import type { OnboardingInput } from './onboarding-input';

import { AppError, ProblemError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import type { TokenStore } from '@/core/api/token-store';
import type { AppLocale } from '@/core/l10n/app-locale';
import { type CrashReporter, reportError } from '@/core/platform/crash-reporter';

type Schemas = components['schemas'];

/** server가 온보딩 입력을 받아들이지 않았습니다(422). 입력은 남아 있어 첫 단계부터 고칩니다. */
export class OnboardingInputRejected extends Error {
  override readonly name = 'OnboardingInputRejected';
  constructor(readonly reason: ProblemError) {
    super('온보딩 입력을 받아들이지 않았습니다');
  }
}

/** 입력을 고쳐야 하는 오류인지. */
export const isInputProblem = (error: unknown): error is ProblemError =>
  error instanceof ProblemError &&
  error.status === 422 &&
  (/^(birth|date|name)\./.test(error.code) || error.code === 'request.inconsistent');

/** 저장할 계정. */
interface Account {
  readonly id: string;
  readonly hasProfile: boolean;
  readonly createProfile: (input: Schemas['ProfileInput']) => Promise<unknown>;
}

export type OnboardingCompleter = ReturnType<typeof createOnboardingCompleter>;

/**
 * 온보딩 입력을 프로필로 저장하고 계정 만들기를 마무리합니다(A17, A18).
 *
 * 프로필 저장, 입력 지우기, 진입 다시 계산 순서입니다. 다음 화면은 진입 갈래가 정합니다. `createProfile`은 있는
 * 프로필을 덮어쓰므로 프로필이 없는 계정에서만 저장합니다.
 */
export function createOnboardingCompleter(options: {
  input: Pick<OnboardingInput, 'load' | 'clear'>;
  /** 로그인한 계정. 로그아웃 상태면 null입니다. */
  account: () => Account | null;
  locale: () => AppLocale;
  currentTimezone: () => string;
  refreshEntry: () => Promise<AppError | null>;
  tokens: Pick<TokenStore, 'subscribe'>;
  reporter: CrashReporter;
}) {
  const { input, account, locale, currentTimezone, refreshEntry, tokens, reporter } = options;
  /**
   * 첫 단계(`onboard-call`)가 보일 입력 오류. 호칭을 고치거나 알리면 비웁니다. 있는 동안에는 같은 입력을 스스로
   * 다시 저장하지 않습니다.
   */
  const rejection = createStore<ProblemError | null>(() => null);
  /** 이번 실행에서 프로필을 저장한 계정. 진입 계산만 실패했을 때 다시 저장하지 않습니다. */
  let savedAccountId: string | null = null;

  tokens.subscribe((event) => {
    if (event === 'signedOut') rejection.setState(null, true);
  });

  async function saveProfile({ id, createProfile }: Account): Promise<void> {
    const { language, isKoreaRegion } = locale();
    const draft = await input.load();
    const birth = birthOf(draft, isKoreaRegion);
    const honorific = draft.honorific?.trim();
    if (!honorific || !birth) throw new Error('온보딩 입력을 다 받지 않았습니다');
    try {
      await createProfile({
        honorific,
        language,
        currentTimezone: currentTimezone(),
        birth,
        notification: { status: 'not_asked' },
      });
    } catch (error) {
      throw isInputProblem(error) ? new OnboardingInputRejected(error) : error;
    }
    savedAccountId = id;
    try {
      await input.clear();
    } catch (error) {
      // 프로필은 저장했으므로 이어 갑니다. 남은 입력은 진입 계산이나 로그아웃 때 다시 지웁니다.
      reportError(reporter, error);
    }
  }

  /** 입력을 프로필로 저장합니다. 입력 오류면 `OnboardingInputRejected`, 그 밖은 원래 오류를 던집니다. */
  async function complete(): Promise<void> {
    const current = account();
    if (!current) throw new Error('로그인하지 않았습니다');
    if (savedAccountId !== current.id) {
      if (current.hasProfile) throw new Error('프로필이 이미 있습니다');
      await saveProfile(current);
    }
    const entryError = await refreshEntry();
    if (entryError) throw entryError;
  }

  /** 프로필을 만들 만큼 입력을 다 받았는지. 읽지 못하면 false입니다. */
  async function isReady(): Promise<boolean> {
    try {
      return isDraftComplete(await input.load(), locale().isKoreaRegion);
    } catch {
      return false;
    }
  }

  return {
    rejection,
    isReady,
    complete,

    /**
     * 로그인이나 약관 동의 직후, 입력을 다 받아 두었으면 저장합니다. 진입까지 다시 계산했으면 true입니다.
     * 실패는 던지지 않습니다. 첫 단계가 이유를 보이거나 다시 저장합니다.
     */
    async completeIfReady(): Promise<boolean> {
      if (!(await isReady())) return false;
      try {
        await complete();
        return true;
      } catch (error) {
        if (error instanceof OnboardingInputRejected) rejection.setState(error.reason, true);
        else if (!(error instanceof AppError)) reportError(reporter, error);
        return false;
      }
    },
  };
}
