import type { QueryClient } from '@tanstack/react-query';

import type { ApiClient } from '@/core/api/client';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import { deviceTimezone } from '@/core/platform/device-timezone';
import type { Database } from '@/core/storage/app-database';
import { createCacheStore } from '@/core/storage/cache-store';
import { showSavedProfile } from '@/features/profile/application/profile-queries';
import { createTimezoneSync } from '@/features/profile/application/timezone-sync';
import { createProfileRepository } from '@/features/profile/data/profile-repository';

export type AccountServices = ReturnType<typeof createAccountServices>;

/** 로그인한 계정 하나의 것들. 기기에 남기는 값은 계정 id로 나눠 둡니다. */
export function createAccountServices(options: {
  accountId: string;
  api: ApiClient;
  database: Database;
  client: QueryClient;
  isReady: () => boolean;
  reporter: CrashReporter;
}) {
  const { accountId, api, database, client, isReady, reporter } = options;
  const cache = createCacheStore(database, accountId);
  const profile = createProfileRepository({
    api,
    cache,
    reporter,
    onCopyChanged: (saved) => {
      showSavedProfile(client, saved);
    },
  });
  return {
    accountId,
    profile,
    /** 기기 시간대가 프로필과 다르면 server에 알립니다. */
    syncTimezone: createTimezoneSync({
      isReady,
      readProfileTimezone: async () => (await profile.copy())?.currentTimezone ?? null,
      deviceTimezone,
      updateProfileTimezone: (currentTimezone) => profile.update({ currentTimezone }),
      reporter,
    }),
  };
}
