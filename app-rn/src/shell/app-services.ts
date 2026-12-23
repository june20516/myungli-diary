import { getLocales } from 'expo-localization';
import { Platform } from 'react-native';
import { createStore } from 'zustand/vanilla';

import { type AccountServices, createAccountServices } from './account-services';
import type { AppEnvironment } from './app-environment';
import { createEntryController, type EntryStatus } from './entry/entry-controller';
import { cleanOnSignOut } from './entry/sign-out-cleaner';
import { createUpdateRecommendation } from './entry/update-recommendation';

import { createAppApi } from '@/core/api/client';
import { resolveAppLocale } from '@/core/l10n/app-locale';
import type { EntryState } from '@/core/navigation/entry-state';
import { reportError } from '@/core/platform/crash-reporter';
import { createAppQueryClient, forgetReceived } from '@/core/query/query-client';
import { createDeviceFlags } from '@/core/storage/device-flags';
import { startDeviceRegistrar } from '@/features/device/application/device-registrar';
import { createThisDevice } from '@/features/device/application/this-device';
import { createDeviceRepository } from '@/features/device/data/device-repository';
import { createOnboardingInput } from '@/features/onboarding/application/onboarding-input';
import { createOnboardingDraftStore } from '@/features/onboarding/data/onboarding-draft-store';
import { profileCopyOptions } from '@/features/profile/application/profile-queries';

export type AppServices = ReturnType<typeof createAppServices>;

/** 프로필이 있는 계정의 갈래. 여기서는 온보딩 입력을 다시 쓰지 않습니다. */
const profiledEntries: ReadonlySet<EntryState | undefined> = new Set([
  'notifyAskRequired',
  'ready',
] as const);

/** 앱이 떠 있는 동안 쓰는 것들을 한 번 만들어 잇습니다. */
export function createAppServices(environment: AppEnvironment) {
  const { database, tokens, reporter, push, appVersion } = environment;
  const platform = Platform.OS === 'android' ? 'android' : 'ios';
  const client = createAppQueryClient(reporter);
  const flags = createDeviceFlags(database);
  const account = createStore<AccountServices | null>(() => null);

  const { api } = createAppApi({
    ...environment,
    language: () => {
      const profile = client.getQueryData(profileCopyOptions(null).queryKey);
      return resolveAppLocale(getLocales()[0], profile?.language ?? null).language;
    },
  });
  const devices = createDeviceRepository(api, flags);
  const thisDevice = createThisDevice({ devices, flags, push, platform, reporter });
  const registrar = startDeviceRegistrar({ thisDevice, push, reporter });

  // 로그아웃하면 기기에 남은 것부터 지우고, 메모리의 값을 버린 뒤, 갈래를 다시 계산합니다.
  cleanOnSignOut({ tokens, database, flags, registrar, push, reporter });
  tokens.subscribe((event) => {
    if (event === 'signedOut') void forgetReceived(client);
  });
  const onboardingInput = createOnboardingInput({
    drafts: createOnboardingDraftStore(database),
    tokens,
    reporter,
  });
  const entry = createEntryController({ ...environment, api, flags, thisDevice, platform });

  const isReady = () => entry.store.getState().snapshot?.entry === 'ready';

  function followAccount({ snapshot }: EntryStatus): void {
    const accountId = snapshot?.me?.accountId ?? null;
    if (accountId === (account.getState()?.accountId ?? null)) return;
    account.setState(
      accountId === null
        ? null
        : createAccountServices({ accountId, api, database, client, isReady, reporter }),
      true,
    );
  }

  /** 로그인 직후 지우지 못한 입력이 나중에 다시 쓰이지 않게 합니다. */
  function clearLeftoverInput(): void {
    onboardingInput.clear().catch((error: unknown) => {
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
    client,
    /** 로그인한 계정의 것들. 로그아웃 상태면 null입니다. */
    account,
    entry,
    thisDevice,
    onboardingInput,
    updateRecommendation: createUpdateRecommendation({ flags, platform, appVersion }),

    /** 앱이 다시 앞으로 왔을 때, 그사이 기기 설정에서 바뀐 것을 맞춥니다. */
    resumed(): void {
      void account.getState()?.syncTimezone();
      void thisDevice.disableIfPermissionOff();
    },
    stop: registrar.stop,
  };
}
