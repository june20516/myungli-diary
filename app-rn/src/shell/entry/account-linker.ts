import type { StoreApi } from 'zustand/vanilla';

import type { EntryStatus } from './entry-controller';

import type { TokenStore } from '@/core/api/token-store';
import { type CrashReporter, reportError } from '@/core/platform/crash-reporter';

/** 로그인한 계정을 알려 줄 외부 SDK. */
export interface LinkedSdk {
  readonly logIn: (accountId: string) => Promise<void>;
  readonly logOut: () => Promise<void>;
}

export type AccountLinker = ReturnType<typeof startAccountLinker>;

/**
 * 로그인한 계정을 crash 보고와 외부 SDK에 잇고, 로그아웃하면 끊습니다(계정 id만, D64).
 *
 * 계정 id는 진입 계산의 결과 하나에서 옵니다. 잇지 못했으면 다음 계산이나 앱으로 돌아올 때 다시 합니다. 이전 실행의
 * 계정이 SDK에 남았을 수 있어, 이은 적이 없어도 로그아웃하면 끊습니다. 순서가 섞이지 않게 하나씩 합니다.
 */
export function startAccountLinker(options: {
  entry: Pick<StoreApi<EntryStatus>, 'getState' | 'subscribe'>;
  tokens: Pick<TokenStore, 'subscribe'>;
  sdks: readonly LinkedSdk[];
  reporter: CrashReporter;
}) {
  const { entry, tokens, sdks, reporter } = options;
  let linkedId: string | null = null;
  let queue = Promise.resolve();

  function enqueue(step: () => Promise<unknown>): void {
    queue = queue.then(async () => {
      try {
        await step();
      } catch (error) {
        reportError(reporter, error);
      }
    });
  }

  /** 계산하는 동안의 값은 로그아웃하기 전 계정일 수 있어 쓰지 않습니다. */
  function link(): void {
    const { snapshot, isComputing, error } = entry.getState();
    const accountId = snapshot?.me?.accountId;
    if (isComputing || error || accountId === undefined || accountId === linkedId) return;
    linkedId = accountId;
    enqueue(async () => {
      reporter.setUser(accountId);
      try {
        await Promise.all(sdks.map((sdk) => sdk.logIn(accountId)));
      } catch (failure) {
        if (linkedId === accountId) linkedId = null;
        throw failure;
      }
    });
  }

  function unlink(): void {
    linkedId = null;
    enqueue(async () => {
      reporter.setUser(null);
      await Promise.all(sdks.map((sdk) => sdk.logOut()));
    });
  }

  const stops = [
    entry.subscribe(link),
    tokens.subscribe((event) => {
      if (event === 'signedOut') unlink();
    }),
  ];
  return {
    /** 앱이 다시 앞으로 왔을 때, 잇지 못했으면 다시 합니다. */
    retry: link,
    stop(): void {
      for (const stop of stops) stop();
    },
  };
}
