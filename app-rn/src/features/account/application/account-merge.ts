import { randomUUID } from 'expo-crypto';
import { createStore } from 'zustand/vanilla';

import type { AccountLinkRepository } from '../data/account-link-repository';

import { AppError, OfflineError, ProblemError, TimeoutError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { type CrashReporter, reportError } from '@/core/platform/crash-reporter';
import type { SocialProvider } from '@/design/components/action/social-providers';
import type { AccountKind } from '@/design/components/input/account-choice';
import type { Authenticate } from '@/features/auth/application/provider-authenticator';
import { AppleWebFailed } from '@/features/auth/model/apple-web-return';
import { SocialSignInCancelled } from '@/features/auth/model/social-sdks';

type Schemas = components['schemas'];

/** 409 `idempotency.in_progress`(앞 요청을 처리하는 중)면 이만큼 기다려 다시 보냅니다. */
export const IN_PROGRESS_DELAY = 1000;
export const IN_PROGRESS_RETRIES = 5;

export type MergeState =
  /** 가져올 계정을 인증하기. `busy`는 인증하는 중인 제공자입니다. */
  | { readonly step: 'auth'; readonly busy: SocialProvider | null }
  /** 인증하고 두 계정의 요약을 받는 중. */
  | { readonly step: 'loading' }
  /** 남길 프로필 고르기. 합치기 토큰은 여기에만 둡니다(D64). */
  | {
      readonly step: 'choose';
      readonly preview: Schemas['MergePreview'];
      readonly selected: AccountKind | null;
      readonly isMerging: boolean;
    };

/** 인증의 결과. `sameAccount`와 `noAccount`는 합칠 다른 계정이 없는 까닭입니다(D85 ④). */
export type MergeAuthOutcome = 'done' | 'cancelled' | 'sameAccount' | 'noAccount' | 'failed';

/** 합치기의 결과. `tokenInvalid`면 인증부터 다시 합니다. */
export type MergeOutcome = 'done' | 'tokenInvalid' | 'failed';

export type AccountMerge = ReturnType<typeof createAccountMerge>;

/**
 * 계정 합치기(D85 ④). 화면을 열 때마다 하나씩 만들고, 화면을 떠나면 합치기 토큰도 함께 사라집니다.
 *
 * 어느 갈래에서도 제공자 쪽의 허가를 취소하지 않고(D95), 로그인 세션을 바꾸지 않습니다.
 */
export function createAccountMerge(options: {
  links: Pick<AccountLinkRepository, 'preview' | 'merge'>;
  authenticate: Authenticate;
  /** 합친 뒤 이 기기에 남은 것을 지우고 새 내 정보를 씁니다. 던지지 않습니다. */
  onMerged: (me: Schemas['Me']) => Promise<void>;
  reporter: CrashReporter;
  newKey?: () => string;
}) {
  const { links, authenticate, onMerged, reporter, newKey = randomUUID } = options;
  const store = createStore<MergeState>(() => ({ step: 'auth', busy: null }));
  /** 요청 키는 합치기 토큰과 고른 프로필마다 하나입니다. */
  const keys = new Map<string, string>();

  const show = (state: MergeState) => {
    store.setState(state, true);
  };

  function keyOf({ mergeToken, profile }: Schemas['MergeRequest']): string {
    const request = JSON.stringify([mergeToken, profile]);
    const key = keys.get(request) ?? newKey();
    keys.set(request, key);
    return key;
  }

  /** 앞 요청을 처리하는 중이면 기다려서, 답을 받지 못했으면 한 번만 같은 키로 다시 보냅니다. */
  async function send(request: Schemas['MergeRequest']): Promise<Schemas['Me']> {
    const key = keyOf(request);
    let waits = 0;
    let isResent = false;
    for (;;) {
      try {
        return await links.merge(request, key);
      } catch (error) {
        if (isInProgress(error) && waits < IN_PROGRESS_RETRIES) {
          waits += 1;
          await delay(IN_PROGRESS_DELAY);
        } else if (isUnanswered(error) && !isResent) {
          isResent = true;
        } else {
          throw error;
        }
      }
    }
  }

  return {
    store,

    /** 가져올 계정을 인증하고 요약을 받습니다. 인증하는 중이면 `cancelled`입니다. */
    async authenticate(provider: SocialProvider): Promise<MergeAuthOutcome> {
      const state = store.getState();
      if (state.step !== 'auth' || state.busy !== null) return 'cancelled';
      show({ step: 'auth', busy: provider });
      try {
        const proof = await authenticate(provider);
        show({ step: 'loading' });
        const preview = await links.preview(proof);
        show({ step: 'choose', preview, selected: null, isMerging: false });
        return 'done';
      } catch (error) {
        show({ step: 'auth', busy: null });
        return authFailureOf(error, reporter);
      }
    },

    choose(selected: AccountKind): void {
      const state = store.getState();
      if (state.step === 'choose' && !state.isMerging) show({ ...state, selected });
    },

    /** 고른 프로필을 남기고 합칩니다. 되돌릴 수 없습니다. */
    async merge(): Promise<MergeOutcome> {
      const state = store.getState();
      if (state.step !== 'choose' || state.selected === null || state.isMerging) return 'failed';
      const { preview, selected } = state;
      show({ ...state, isMerging: true });
      try {
        await onMerged(await send({ mergeToken: preview.mergeToken, profile: selected }));
        return 'done';
      } catch (error) {
        if (error instanceof ProblemError && error.code === 'merge.token_invalid') {
          show({ step: 'auth', busy: null });
          return 'tokenInvalid';
        }
        if (!(error instanceof AppError)) reportError(reporter, error);
        show({ ...state, isMerging: false });
        return 'failed';
      }
    },
  };
}

function authFailureOf(error: unknown, reporter: CrashReporter): MergeAuthOutcome {
  if (error instanceof SocialSignInCancelled) return 'cancelled';
  if (error instanceof AppleWebFailed) {
    return error.reason === 'userCancelled' ? 'cancelled' : 'failed';
  }
  if (error instanceof ProblemError && error.code === 'merge.same_account') return 'sameAccount';
  if (error instanceof ProblemError && error.code === 'merge.no_account') return 'noAccount';
  if (!(error instanceof AppError)) reportError(reporter, error);
  return 'failed';
}

const isInProgress = (error: unknown): boolean =>
  error instanceof ProblemError && error.code === 'idempotency.in_progress';

const isUnanswered = (error: unknown): boolean =>
  error instanceof OfflineError || error instanceof TimeoutError;

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
