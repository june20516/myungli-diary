import { createStore } from 'zustand/vanilla';

import { AppError, UnexpectedError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import type { RewardedAd, RewardedAds, RewardedResult } from '@/core/platform/ads';
import {
  type CrashReporter,
  guardUnexpected,
  reportError,
  reportUnlessAppError,
} from '@/core/platform/crash-reporter';

type EvidenceAccess = components['schemas']['EvidenceAccess'];

/** 광고를 끝까지 본 뒤 권한이 생겼는지 묻는 간격과 최대 시간(A26). */
export const GRANT_INTERVAL_MS = 2_000;
export const GRANT_TIMEOUT_MS = 30_000;

/** 근거 시트의 열람 상태. */
export interface EvidenceUnlockState {
  /** `lockedNoAd`는 지금 볼 광고가 없는 것, `unlocking`은 권한이 생겼는지 확인하는 중입니다. */
  readonly access: 'locked' | 'lockedNoAd' | 'unlocking' | 'unlocked';
  /** 광고를 불러 둬 버튼을 누를 수 있는지. */
  readonly isAdReady?: boolean;
  /** 권한이 생겨 응답을 다시 받는 중인지. */
  readonly isRefreshing?: boolean;
  /** 권한이 생긴 뒤 응답을 다시 받지 못한 까닭. */
  readonly refreshError?: AppError;
}

/** 근거를 담은 응답에서 이 흐름이 보는 것. */
export interface EvidenceStatus {
  readonly access: EvidenceAccess;
  /** 지금 광고로 풀 수 있는지. 풀어도 다시 받는 응답이 이 응답이 아니면 거짓입니다(A141 ④). */
  readonly canWatchAd: boolean;
}

/** 광고를 봤는데 열지 못했습니다. 끝까지 봤지만 권한이 오지 않았으면 `null`입니다. */
type OnFailure = (error: AppError | null) => void;

export type EvidenceUnlock = ReturnType<typeof createEvidenceUnlock>;

/**
 * 근거 시트 하나의 잠금 해제 흐름(A26, D60).
 *
 * - 잠겨 있으면 광고를 미리 불러 두고, 이미 권한이 있는지 한 번 조용히 묻습니다(확인 중에 시트를 닫았던 경우 등).
 * - 광고를 끝까지 보면 권한이 생길 때까지 묻고, 생기면 응답을 다시 받습니다. 열렸는지는 다시 받은 응답으로만 정합니다.
 * - 한 번 열리면 응답이 다시 잠겨도 시트를 닫을 때까지 열린 채입니다(D132).
 */
export function createEvidenceUnlock(options: {
  status: EvidenceStatus;
  /** 캐시를 건너뛰고 응답을 다시 받아 열람 상태를 줍니다. */
  reload: () => Promise<EvidenceAccess>;
  loadAd: () => ReturnType<RewardedAds['load']>;
  /** 근거 열람 권한이 있는지 server에 묻습니다. */
  askInsight: () => Promise<boolean>;
  /** 근거가 열렸습니다. */
  onUnlocked: () => void;
  reporter: CrashReporter;
}) {
  const { reload, loadAd, askInsight, onUnlocked, reporter } = options;
  let { status } = options;
  const store = createStore<EvidenceUnlockState>(() => ({ access: status.access }));
  let ad: RewardedAd | null = null;
  let onFailure: OnFailure = () => undefined;
  /** 시트가 닫히면 끝나는 신호. 기다리던 일은 이것을 보고 멈춥니다. */
  let life = new AbortController();
  let cancelGrant: () => void = () => undefined;
  /** 마지막 다시 받기가 광고를 본 뒤의 것인지. */
  let isAfterAd = false;

  const set = (state: EvidenceUnlockState) => {
    store.setState(state, true);
  };
  const isUnlocked = () => store.getState().access === 'unlocked';

  function open(): void {
    set({ access: 'unlocked' });
    onUnlocked();
  }

  /** 잠긴 채라면 불러 둔 광고에 맞춰 버튼을 켜거나 끕니다. */
  function showAd(): void {
    const { access } = store.getState();
    if (access !== 'locked' && access !== 'lockedNoAd') return;
    set(ad && status.canWatchAd ? { access: 'locked', isAdReady: true } : { access: 'lockedNoAd' });
  }

  async function prepareAd(signal: AbortSignal): Promise<void> {
    if (status.canWatchAd && !ad) {
      const loaded = await loadAd().catch((error: unknown) => {
        reportUnlessAppError(reporter, error);
        return null;
      });
      if (signal.aborted) return;
      ad ??= loaded;
    }
    showAd();
  }

  /** 묻지 못했으면 아직 없는 것으로 봅니다. 예상 밖 오류만 돌려줍니다. */
  async function askGrant(): Promise<boolean | AppError> {
    try {
      return await askInsight();
    } catch (error) {
      if (error instanceof AppError) return false;
      reportError(reporter, error);
      return new UnexpectedError(error);
    }
  }

  async function refreshIfGranted(signal: AbortSignal): Promise<void> {
    const answer = await askGrant();
    if (signal.aborted || answer !== true) return;
    if (!isUnlocked() && !store.getState().isRefreshing) await refresh(signal, false);
  }

  /** 광고로 풀 수 없는 응답이면 권한도 묻지 않습니다(A141 ④). */
  async function prepare(signal: AbortSignal): Promise<void> {
    await Promise.all([prepareAd(signal), status.canWatchAd && refreshIfGranted(signal)]);
  }

  /** 권한이 생길 때까지 묻습니다. 요청이 늦어도 정한 시간이 지나면 끝나고, 늦은 답은 버립니다. */
  async function waitForGrant(): Promise<true | AppError | 'expired' | 'cancelled'> {
    let isOver = false;
    let deadline: ReturnType<typeof setTimeout> | undefined;
    let interval: ReturnType<typeof setTimeout> | undefined;
    const over = new Promise<'expired' | 'cancelled'>((resolve) => {
      deadline = setTimeout(() => {
        resolve('expired');
      }, GRANT_TIMEOUT_MS);
      cancelGrant = () => {
        resolve('cancelled');
      };
    });
    const poll = async (): Promise<true | AppError | 'cancelled'> => {
      while (!isOver) {
        await new Promise<void>((resolve) => {
          interval = setTimeout(resolve, GRANT_INTERVAL_MS);
        });
        const answer = await askGrant();
        if (answer !== false) return answer;
      }
      return 'cancelled';
    };
    const result = await Promise.race([poll(), over]);
    isOver = true;
    clearTimeout(deadline);
    clearTimeout(interval);
    return result;
  }

  async function confirmGrant(signal: AbortSignal): Promise<void> {
    set({ access: 'unlocking' });
    const result = await waitForGrant();
    if (signal.aborted || result === 'cancelled') return;
    if (result === true) {
      await refresh(signal, true);
      return;
    }
    set({ access: 'locked' });
    onFailure(result === 'expired' ? null : result);
    await prepareAd(signal);
  }

  async function refresh(signal: AbortSignal, afterAd: boolean): Promise<void> {
    isAfterAd = afterAd;
    set({ access: 'unlocking', isRefreshing: true });
    let access: EvidenceAccess;
    try {
      access = await guardUnexpected(reporter, reload);
    } catch (error) {
      if (!signal.aborted) set({ access: 'unlocking', refreshError: error as AppError });
      return;
    }
    if (signal.aborted) return;
    if (access === 'unlocked') {
      open();
      return;
    }
    set({ access: 'locked' });
    if (afterAd) onFailure(null);
    await prepareAd(signal);
  }

  return {
    store,

    /** 시트가 열려 있는 동안 돌립니다. 돌려준 함수를 부르면 멈추고, 그 뒤에는 아무것도 알리지 않습니다. */
    start(listener: OnFailure): () => void {
      life = new AbortController();
      const current = life;
      onFailure = listener;
      if (isUnlocked()) onUnlocked();
      else void prepare(current.signal);
      return () => {
        current.abort();
        cancelGrant();
        ad = null;
      };
    },

    /** 근거를 담은 응답이 바뀌면 부릅니다. 다른 길로 열려도 따라 열립니다. */
    follow(next: EvidenceStatus): void {
      const previous = status;
      status = next;
      // 다시 받는 중이면 그 결과는 `refresh`가 정합니다.
      if (store.getState().isRefreshing || isUnlocked()) return;
      if (next.access === 'unlocked') {
        cancelGrant();
        open();
      } else if (next.canWatchAd !== previous.canWatchAd) {
        if (next.canWatchAd) void prepare(life.signal);
        else showAd();
      }
    },

    /** 불러 둔 광고를 보입니다. 광고를 보는 동안은 버튼을 끕니다. */
    async watchAd(): Promise<void> {
      const shown = ad;
      const { signal } = life;
      if (!shown || store.getState().access !== 'locked' || !status.canWatchAd) return;
      ad = null;
      set({ access: 'locked' });
      const result = await guardUnexpected(reporter, () => shown.show()).catch(
        (error: unknown): RewardedResult => ({ kind: 'failed', error: error as AppError }),
      );
      // 광고를 보는 동안 다른 길로 열렸으면 더 할 일이 없습니다.
      if (signal.aborted || isUnlocked()) return;
      if (result.kind === 'earned') {
        await confirmGrant(signal);
        return;
      }
      if (result.kind === 'failed') onFailure(result.error);
      await prepareAd(signal);
    },

    /** 권한이 생긴 뒤 받지 못한 응답을 다시 받습니다. */
    retry: () => refresh(life.signal, isAfterAd),
  };
}
