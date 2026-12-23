import { createStore } from 'zustand/vanilla';

import { isOlder, requireAppVersion } from './app-version';
import { computeEntry } from './compute-entry';

import { AppError, ProblemError, UnexpectedError } from '@/core/api/app-error';
import { type ApiClient, dataOf } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';
import type { TokenStore } from '@/core/api/token-store';
import type { EntryState } from '@/core/navigation/entry-state';
import type { AdConsent, AdConsentResult } from '@/core/platform/ad-consent';
import { type CrashReporter, reportUnlessAppError } from '@/core/platform/crash-reporter';
import { type DeviceFlags, INSTALLED_KEY } from '@/core/storage/device-flags';
import type { ThisDevice } from '@/features/device/application/this-device';

type Schemas = components['schemas'];
type Me = Schemas['Me'];
type AppConfig = Schemas['AppConfig'];

/** 진입 갈래와, 그 계산이 받은 내 정보와 앱 설정. */
export interface EntrySnapshot {
  readonly entry: EntryState;
  /** 로그아웃 상태면 null입니다. */
  readonly me: Me | null;
  /** 법적 문서 주소(D80)와 권장 버전(D154)을 다시 받지 않고 여기서 씁니다. */
  readonly config: AppConfig | null;
}

export interface EntryStatus {
  /** 마지막으로 끝난 계산. 다시 계산하는 동안이나 실패한 뒤에도 남아 갈래가 launch로 돌아가지 않습니다. */
  readonly snapshot: EntrySnapshot | null;
  readonly error: AppError | null;
  readonly isComputing: boolean;
}

/** 이미 알아 다시 받지 않을 값. */
interface Known {
  readonly me?: Me;
  readonly config?: AppConfig | null | undefined;
}

export type EntryController = ReturnType<typeof createEntryController>;

/** 이전에 끝내지 못한 세션을 끝내느라 진입을 막는 최대 시간. */
export const REVOKE_TIME_LIMIT = 3000;

/**
 * 진입 갈래를 계산합니다: 재설치 확인 → 남은 세션 끝내기 → 앱 설정 → 로그인 확인 → 내 정보 → 이 기기의 알림 → 광고 동의.
 *
 * 스스로 다시 시도하지 않습니다. 토큰 이벤트(로그아웃, 약관 동의 필요)를 받으면 다시 계산합니다.
 */
export function createEntryController(options: {
  api: ApiClient;
  tokens: TokenStore;
  flags: DeviceFlags;
  thisDevice: Pick<ThisDevice, 'ensure' | 'disableIfPermissionOff'>;
  /** 이전에 server에서 끝내지 못한 세션을 끝냅니다. 던지지 않습니다. */
  revokePending: () => Promise<void>;
  adConsent: AdConsent;
  /** 광고 동의 창이 뜨기 직전에 부르고 끝나기를 기다립니다. */
  beforeAdConsentWindow: () => Promise<void>;
  platform: 'ios' | 'android';
  /** 예: `2.0.0`. 빌드 번호(`+2`)는 떼고 견줍니다. */
  appVersion: string;
  reporter: CrashReporter;
}) {
  const { api, tokens, flags, thisDevice, adConsent, platform, appVersion, reporter } = options;
  const { beforeAdConsentWindow, revokePending } = options;
  const store = createStore<EntryStatus>(() => ({
    snapshot: null,
    error: null,
    isComputing: true,
  }));
  /** 마지막에 시작한 계산. 앞선 계산의 결과는 버립니다. */
  let latest: Promise<void> = Promise.resolve();
  let gathering: Promise<AdConsentResult> | null = null;

  const fetchMe = () => dataOf(api.GET('/v1/me'));

  /** 다시 설치했으면 이전 설치의 Keychain 토큰을 버립니다. 지울 로컬 데이터가 없어 로그아웃이 아닙니다. */
  async function discardPreviousInstall(): Promise<void> {
    if (await flags.readBoolean(INSTALLED_KEY)) return;
    await tokens.discardWithoutEvent();
    await flags.writeBoolean(INSTALLED_KEY, true);
  }

  /** 401이면 남은 토큰을 지우고 로그아웃으로 봅니다. */
  async function readMe(): Promise<Me | null> {
    try {
      return await fetchMe();
    } catch (error) {
      if (!isUnauthorized(error)) throw error;
      // refresh가 거부돼 이미 로그아웃했으면 이벤트를 두 번 내지 않습니다.
      if (await tokens.hasSession()) await tokens.signOut();
      return null;
    }
  }

  /**
   * 회원이면 이 기기를 등록하고 알림을 정했는지 봅니다. 등록하지 못하면 막지 않고 정한 것으로 봅니다. 다음 실행에서
   * 다시 봅니다.
   */
  async function isNotificationUndecided(me: Me | null): Promise<boolean> {
    if (!me || me.consentRequired || !me.hasProfile) return false;
    try {
      const device = await thisDevice.ensure();
      void thisDevice.disableIfPermissionOff();
      return device.notification.status === 'not_asked';
    } catch (error) {
      reportUnlessAppError(reporter, error);
      return false;
    }
  }

  /** 버전이 낮으면 로그인했어도 내 정보를 받지 않습니다. */
  async function compute(known: Known): Promise<EntrySnapshot> {
    const version = requireAppVersion(appVersion);
    await discardPreviousInstall();
    await waitAtMost(REVOKE_TIME_LIMIT, revokePending());
    const config = known.config ?? (await dataOf(api.GET('/v1/app-config')));
    const minimumVersion = requireAppVersion(config.minimumVersion[platform]);
    const isSupported = !isOlder(version, minimumVersion);

    const isSignedIn = isSupported && (await tokens.hasSession());
    const me = isSignedIn ? (known.me ?? (await readMe())) : null;
    const entry = computeEntry({
      isSupported,
      me,
      isNotificationUndecided: await isNotificationUndecided(me),
    });
    // 알림을 묻는 화면의 권한 창과 ATT 창이 겹치면 ATT가 뜨지 않아, 광고 동의는 그 화면 뒤에 묻습니다(AQ4-A1).
    if (entry === 'ready') await gatherAdConsent();
    return { entry, me, config };
  }

  /** 실행마다 한 번 거칩니다(D157 ①). 결과는 기기에 남기지 않습니다. */
  function gatherAdConsent(): Promise<AdConsentResult> {
    gathering ??= adConsent.gather({ beforeWindow: beforeAdConsentWindow });
    return gathering;
  }

  /** 새로 계산합니다. 겹치면 마지막에 시작한 계산의 결과만 남습니다. */
  function recompute(known: Known = {}): Promise<void> {
    store.setState({ isComputing: true });
    const finish = (result: Partial<EntryStatus>) => {
      if (latest === computation) store.setState({ ...result, isComputing: false });
    };
    const computation = compute(known).then(
      (snapshot) => {
        finish({ snapshot, error: null });
      },
      (error: unknown) => {
        reportUnlessAppError(reporter, error);
        finish({ error: error instanceof AppError ? error : new UnexpectedError(error) });
      },
    );
    latest = computation;
    return latestSettled();
  }

  /** 기다리는 사이 새로 시작한 계산까지 끝나기를 기다립니다. */
  async function latestSettled(): Promise<void> {
    const waited = latest;
    await waited;
    if (waited !== latest) await latestSettled();
  }

  /** 계산이 끝난 뒤 오류를 돌려줍니다. 실패해도 갈래는 그대로라, 부른 화면이 알리고 다시 시도를 받습니다. */
  async function recomputeOrError(known?: Known): Promise<AppError | null> {
    await recompute(known);
    return store.getState().error;
  }

  tokens.subscribe((event) => {
    if (event === 'signedOut') {
      // 다시 계산하지 못해도 이전 계정의 갈래가 남지 않게 먼저 로그아웃으로 둡니다.
      store.setState(({ snapshot }) => ({
        snapshot: { entry: 'signedOut', me: null, config: snapshot?.config ?? null },
      }));
    }
    void recompute();
  });

  return {
    store,
    start: (): Promise<void> => recompute(),

    /** 로그인, 온보딩, 약관 동의가 끝나면 부릅니다. */
    refresh: (): Promise<AppError | null> => recomputeOrError(),

    /** 응답이 곧 새 내 정보일 때(계정 합치기) 다시 받지 않고 갈래를 계산합니다. */
    applyMe: (me: Me): Promise<AppError | null> =>
      recomputeOrError({ me, config: store.getState().snapshot?.config }),

    /**
     * 갈래는 그대로 두고 내 정보만 다시 받습니다(구매 뒤 광고 제거 상태). 로그아웃 상태거나 계산 중이면 하지 않고,
     * 받는 사이 새로 계산했으면 버립니다. 실패하면 이전 값을 둡니다.
     */
    async reloadMe(): Promise<void> {
      const before = store.getState();
      if (before.isComputing || !before.snapshot?.me) return;
      try {
        const me = await fetchMe();
        if (store.getState() !== before) return;
        store.setState({ snapshot: { ...before.snapshot, me } });
      } catch (error) {
        reportUnlessAppError(reporter, error);
      }
    },
  };
}

const isUnauthorized = (error: unknown): boolean =>
  (error instanceof ProblemError || error instanceof UnexpectedError) && error.status === 401;

/** `work`를 기다리되 `limit`ms가 지나면 뒤에서 이어지게 두고 넘어갑니다. */
async function waitAtMost(limit: number, work: Promise<void>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeUp = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, limit);
  });
  await Promise.race([work, timeUp]);
  clearTimeout(timer);
}
