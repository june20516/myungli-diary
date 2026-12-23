import type { QueryClient } from '@tanstack/react-query';

import type { ApiClient } from '@/core/api/client';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import { createSajuQueries } from '@/core/query/saju-queries';
import type { Database } from '@/core/storage/app-database';
import { createCacheStore } from '@/core/storage/cache-store';
import { createDiaryRepository } from '@/features/diary/data/diary-repository';
import { createGlossaryRepository } from '@/features/glossary/data/glossary-repository';
import { showSavedProfile } from '@/features/profile/application/profile-queries';
import { createTimezoneSync } from '@/features/profile/application/timezone-sync';
import { createProfileRepository } from '@/features/profile/data/profile-repository';
import { createScheduleRepository } from '@/features/schedule/data/schedule-repository';
import { createTodayServices } from '@/features/today/application/today-services';

export type AccountServices = ReturnType<typeof createAccountServices>;

/** 로그인한 계정 하나의 것들. 기기에 남기는 값은 계정 id로 나눠 둡니다. */
export function createAccountServices(options: {
  accountId: string;
  api: ApiClient;
  database: Database;
  client: QueryClient;
  deviceTimezone: () => string | null;
  isReady: () => boolean;
  reporter: CrashReporter;
}) {
  const { accountId, api, database, client, deviceTimezone, isReady, reporter } = options;
  const cache = createCacheStore(database, accountId);
  const profile = createProfileRepository({
    api,
    cache,
    reporter,
    onCopyChanged: (saved) => {
      showSavedProfile(client, saved);
      void saju.profileChanged();
    },
  });
  /** 기기 시간대가 프로필과 다르면 server에 알립니다. */
  const syncTimezone = createTimezoneSync({
    isReady,
    readProfileTimezone: async () => (await profile.copy())?.currentTimezone ?? null,
    deviceTimezone,
    updateProfileTimezone: (currentTimezone) => profile.update({ currentTimezone }),
    reporter,
  });
  const saju = createSajuQueries({ client, syncTimezone, readProfile: profile.copy, reporter });
  const today = createTodayServices({ api, cache, client, saju, reporter });
  return {
    accountId,
    profile,
    syncTimezone,
    saju,
    today,
    glossary: createGlossaryRepository({ api, cache, reporter }),
    diaries: createDiaryRepository(api),
    schedules: createScheduleRepository(api),
    /** 다른 계정으로 바뀌거나 로그아웃할 때 부릅니다. */
    stop: today.stop,
  };
}
