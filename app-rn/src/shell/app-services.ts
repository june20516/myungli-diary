import { getLocales } from 'expo-localization';
import { Platform } from 'react-native';
import { createStore } from 'zustand/vanilla';

import { type AccountServices, createAccountServices } from './account-services';
import type { AppEnvironment } from './app-environment';
import { createAuthServices } from './auth-services';
import { startAccountLinker } from './entry/account-linker';
import { createEntryController, type EntryStatus } from './entry/entry-controller';
import { createPendingRevocations } from './entry/pending-revocations';
import { createSignOut } from './entry/sign-out';
import { cleanOnSignOut } from './entry/sign-out-cleaner';
import { createUpdateRecommendation } from './entry/update-recommendation';
import { createIdentityServices } from './identity-services';
import { createOnboardingServices } from './onboarding-services';
import { createSplashGate } from './splash/splash-gate';

import { createAppApi } from '@/core/api/client';
import { FALLBACK_TIMEZONE } from '@/core/clock/timezone';
import { resolveAppLocale } from '@/core/l10n/app-locale';
import type { EntryState } from '@/core/navigation/entry-state';
import { reportError } from '@/core/platform/crash-reporter';
import { createAppQueryClient, forgetReceived } from '@/core/query/query-client';
import { createDeviceFlags } from '@/core/storage/device-flags';
import { startDeviceRegistrar } from '@/features/device/application/device-registrar';
import { createThisDevice } from '@/features/device/application/this-device';
import { createDeviceRepository } from '@/features/device/data/device-repository';
import { createDictionaryGapReporter } from '@/features/glossary/application/dictionary-gaps';
import { profileCopyOptions } from '@/features/profile/application/profile-queries';
import { createPurchaseServices } from '@/features/purchase/application/purchase-services';
import { createPurchaseRepository } from '@/features/purchase/data/purchase-repository';

export type AppServices = ReturnType<typeof createAppServices>;

/** 프로필이 있는 계정의 갈래. 여기서는 온보딩 입력을 다시 쓰지 않습니다. */
const profiledEntries: ReadonlySet<EntryState | undefined> = new Set([
  'notifyAskRequired',
  'ready',
] as const);

/** 앱이 떠 있는 동안 쓰는 것들을 한 번 만들어 잇습니다. */
export function createAppServices(environment: AppEnvironment) {
  const { database, secureStore, tokens, reporter, push, appVersion, device, clock } = environment;
  const platform = Platform.OS === 'android' ? 'android' : 'ios';
  const client = createAppQueryClient(reporter);
  const flags = createDeviceFlags(database);
  const account = createStore<AccountServices | null>(() => null);

  const locale = () => {
    const profile = client.getQueryData(profileCopyOptions(null).queryKey);
    return resolveAppLocale(device.locale ?? getLocales()[0], profile?.language ?? null);
  };
  const { api, apiWithoutRecovery, apiWithoutSession } = createAppApi({
    ...environment,
    language: () => locale().language,
  });
  const pending = createPendingRevocations({ secureStore, apiWithoutSession, reporter });
  const devices = createDeviceRepository(api, flags);
  const thisDevice = createThisDevice({ devices, flags, push, platform, reporter });
  const registrar = startDeviceRegistrar({ thisDevice, push, reporter });

  // 로그아웃하면 기기에 남은 것부터 지우고, 메모리의 값을 버린 뒤, 갈래를 다시 계산합니다.
  cleanOnSignOut({ tokens, database, flags, registrar, push, reporter });
  tokens.subscribe((event) => {
    if (event === 'signedOut') void forgetReceived(client);
  });
  const splash = createSplashGate(environment.onSplashGone);
  const entry = createEntryController({
    ...environment,
    ...{ api, flags, thisDevice, platform },
    beforeAdConsentWindow: () => splash.clearForWindow(),
    revokePending: pending.revokeAll,
  });
  const linker = startAccountLinker({
    entry: entry.store,
    tokens,
    sdks: [environment.purchases],
    reporter,
  });
  const purchasing = createPurchaseServices({
    ...environment,
    repository: createPurchaseRepository(api),
    reloadMe: () => entry.reloadMe(),
  });
  const onboarding = createOnboardingServices({
    ...{ api, database, flags, tokens, reporter, locale },
    currentTimezone: () => device.timezone() ?? FALLBACK_TIMEZONE,
    account: () => {
      const { me } = entry.store.getState().snapshot ?? {};
      const { profile } = account.getState() ?? {};
      return me && profile
        ? { id: me.accountId, hasProfile: me.hasProfile, createProfile: profile.create }
        : null;
    },
    refreshEntry: entry.refresh,
  });

  const { authenticate, logout, ...authentication } = createAuthServices({
    ...{ api, apiWithoutRecovery, tokens, reporter, platform },
    ...{ sdks: environment.socialSdks, onboarding, entry },
    onRevokeFailed: pending.keepIfRetryable,
  });
  const identity = createIdentityServices({
    ...{ api, tokens, database, client, entry, authenticate, reporter },
    currentAccount: account.getState,
  });

  const signOut = createSignOut({
    tokens,
    revoke: logout,
    onRevokeFailed: pending.keepIfRetryable,
    releaseDevice: () => {
      registrar.releaseForSignOut();
    },
  });

  const isReady = () => entry.store.getState().snapshot?.entry === 'ready';

  const readMe = () => entry.store.getState().snapshot?.me ?? null;

  function followAccount({ snapshot }: EntryStatus): void {
    const accountId = snapshot?.me?.accountId ?? null;
    const previous = account.getState();
    if (accountId === (previous?.accountId ?? null)) return;
    previous?.stop();
    account.setState(
      accountId === null
        ? null
        : createAccountServices({
            ...{ accountId, api, database, client, clock, isReady, reporter },
            ...{ push, thisDevice, signOut },
            me: { read: readMe, subscribe: entry.store.subscribe },
            deviceTimezone: device.timezone,
          }),
      true,
    );
  }

  /** 로그인 직후 지우지 못한 입력이 나중에 다시 쓰이지 않게 합니다. */
  function clearLeftoverInput(): void {
    onboarding.input.clear().catch((error: unknown) => {
      reportError(reporter, error);
    });
  }

  entry.store.subscribe((status, before) => {
    followAccount(status);
    const now = status.snapshot?.entry;
    const previous = before.snapshot?.entry;
    if (now === previous) return;
    registrar.entryChanged(now === 'ready');
    if (profiledEntries.has(now) && !profiledEntries.has(previous)) clearLeftoverInput();
    if (now === 'ready') void account.getState()?.syncTimezone();
  });

  return {
    ...environment,
    api,
    ads: environment.createAds(api),
    client,
    /** 로그인한 계정의 것들. 로그아웃 상태면 null입니다. */
    account,
    entry,
    splash,
    thisDevice,
    onboarding,
    purchasing,
    reportDictionaryGaps: createDictionaryGapReporter(reporter),
    ...authentication,
    ...identity,
    updateRecommendation: createUpdateRecommendation({ flags, platform, appVersion }),

    /** 앱이 다시 앞으로 왔을 때, 그사이 기기 설정에서 바뀐 것을 맞춥니다. */
    resumed(): void {
      void account.getState()?.syncTimezone();
      void thisDevice.disableIfPermissionOff();
      linker.retry();
    },
    stop: (): void => {
      registrar.stop();
      linker.stop();
    },
  };
}
