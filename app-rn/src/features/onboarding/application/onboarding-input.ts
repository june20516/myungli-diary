import { createStore } from 'zustand/vanilla';

import type { OnboardingDraftStore } from '../data/onboarding-draft-store';
import { EMPTY_DRAFT, type OnboardingDraft } from '../model/onboarding-draft';

import type { TokenStore } from '@/core/api/token-store';
import { type CrashReporter, reportError } from '@/core/platform/crash-reporter';

export type OnboardingInput = ReturnType<typeof createOnboardingInput>;

/** 온보딩 입력의 지금 값. 바꿀 때마다 저장해 앱을 껐다 켜도 이어집니다. */
export function createOnboardingInput(options: {
  drafts: OnboardingDraftStore;
  tokens: Pick<TokenStore, 'subscribe'>;
  reporter: CrashReporter;
}) {
  const { drafts, tokens, reporter } = options;
  /** 저장한 입력을 읽기 전이면 null입니다. */
  const store = createStore<OnboardingDraft | null>(() => null);
  /** 비울 때마다 늘어납니다. 그 전에 시작한 읽기와 쓰기가 지운 입력을 되살리지 않게 합니다. */
  let generation = 0;
  let loading: Promise<OnboardingDraft> | null = null;
  let lastWrite: Promise<void> = Promise.resolve();

  /** 저장 순서를 부른 순서로 맞춥니다. */
  function enqueue(write: () => Promise<void>): Promise<void> {
    const next = lastWrite.then(write);
    lastWrite = next.catch(() => undefined);
    return next;
  }

  async function readSaved(): Promise<OnboardingDraft> {
    const startedIn = generation;
    const saved = await drafts.read();
    if (startedIn === generation) store.setState(saved ?? EMPTY_DRAFT, true);
    return store.getState() ?? EMPTY_DRAFT;
  }

  function load(): Promise<OnboardingDraft> {
    const current = store.getState();
    if (current) return Promise.resolve(current);
    loading ??= readSaved().finally(() => {
      loading = null;
    });
    return loading;
  }

  /** 입력과 저장한 행을 지웁니다(프로필을 만든 뒤, 로그아웃). */
  function clear(): Promise<void> {
    generation += 1;
    store.setState(EMPTY_DRAFT, true);
    return enqueue(() => drafts.clear());
  }

  tokens.subscribe((event) => {
    if (event !== 'signedOut') return;
    clear().catch((error: unknown) => {
      reportError(reporter, error);
    });
  });

  return {
    store,
    load,
    clear,

    /** 일부 값을 바꾸고 저장합니다. 저장에 실패하면 던지지만 바꾼 값은 남습니다. */
    async update(change: Partial<OnboardingDraft>): Promise<void> {
      const startedIn = generation;
      await load();
      if (startedIn !== generation) return;
      const draft = { ...EMPTY_DRAFT, ...store.getState(), ...change };
      store.setState(draft, true);
      await enqueue(async () => {
        if (startedIn === generation) await drafts.write(draft);
      });
    },
  };
}
