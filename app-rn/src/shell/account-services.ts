import type { QueryClient } from '@tanstack/react-query';

import type { ApiClient } from '@/core/api/client';
import type { Clock } from '@/core/clock/clock';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import { readDeviceInfo } from '@/core/platform/device-info';
import type { PushMessaging } from '@/core/platform/push';
import { createSajuQueries } from '@/core/query/saju-queries';
import type { Database } from '@/core/storage/app-database';
import { createCacheStore } from '@/core/storage/cache-store';
import { createCalendarMonths } from '@/features/calendar/application/calendar-query';
import { createCalendarRepository } from '@/features/calendar/data/calendar-repository';
import { createInquirySender, createSentNotice } from '@/features/contact/application/contact';
import { createInquiryRepository } from '@/features/contact/data/inquiry-repository';
import type { ThisDevice } from '@/features/device/application/this-device';
import { createDiaryEditorOpener } from '@/features/diary/application/diary-editor';
import { createDiaryRemoval } from '@/features/diary/application/diary-removal';
import { createDiaryDraftStore } from '@/features/diary/data/diary-draft-store';
import { createDiaryRepository } from '@/features/diary/data/diary-repository';
import { createGlossaryRepository } from '@/features/glossary/data/glossary-repository';
import { createChartServices } from '@/features/me/application/chart-services';
import { diaryStatsOptions } from '@/features/me/application/diary-stats-query';
import {
  createInsightService,
  type MeSource,
} from '@/features/monetization/application/insight-service';
import { createEntitlementsRepository } from '@/features/monetization/data/entitlements-repository';
import { createStepEdits } from '@/features/onboarding/application/step-edits';
import { createProfileEditing } from '@/features/profile/application/profile-editing';
import { showSavedProfile } from '@/features/profile/application/profile-queries';
import { createTimezoneSync } from '@/features/profile/application/timezone-sync';
import { createProfileRepository } from '@/features/profile/data/profile-repository';
import { createScheduleEditor } from '@/features/schedule/application/schedule-editor';
import { createScheduleRepository } from '@/features/schedule/data/schedule-repository';
import { createSettingsService } from '@/features/settings/application/settings-service';
import { createTodayServices } from '@/features/today/application/today-services';

export type AccountServices = ReturnType<typeof createAccountServices>;

/** 로그인한 계정 하나의 것들. 기기에 남기는 값은 계정 id로 나눠 둡니다. */
export function createAccountServices(options: {
  accountId: string;
  api: ApiClient;
  database: Database;
  client: QueryClient;
  clock: Clock;
  me: MeSource;
  deviceTimezone: () => string | null;
  isReady: () => boolean;
  reporter: CrashReporter;
  push: PushMessaging;
  thisDevice: ThisDevice;
  signOut: () => Promise<void>;
}) {
  const { accountId, api, database, client, clock, me } = options;
  const { deviceTimezone, isReady, reporter, push, thisDevice, signOut } = options;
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
  const chart = createChartServices({ api, cache, saju, reporter });
  const calendar = createCalendarMonths({
    ...{ queries: saju, reporter },
    repository: createCalendarRepository({ api, cache, reporter }),
  });

  const diaries = createDiaryRepository(api);
  const drafts = createDiaryDraftStore(database, accountId);
  const schedules = createScheduleRepository(api);

  const inquiries = createInquiryRepository(api);

  const insight = createInsightService({
    ...{ accountId, me, clock },
    entitlements: createEntitlementsRepository(api),
  });
  // 권한이 끝나면 들고 있는 열린 응답을 다시 받아 잠급니다(D132). 로그아웃해서 없어진 것이면 받지 않습니다.
  const stopRelocking = insight.current.subscribe((now, before) => {
    if (!before || now || !me.read()) return;
    void today.relock();
    void chart.relock();
  });

  return {
    accountId,
    profile,
    syncTimezone,
    saju,
    today,
    chart,
    calendar,
    insight,
    /** 근거 하나가 열린 뒤, 잠긴 채 받아 둔 나머지 응답도 열리게 합니다. 실패는 그 안에서 보고합니다. */
    async unlockOthers(): Promise<void> {
      await Promise.all([calendar.forgetLocked(), chart.forgetLocked(), today.unlock()]);
    },
    glossary: createGlossaryRepository({ api, cache, reporter }),
    diaries,
    removeDiary: createDiaryRemoval({ diaries, drafts, client, reporter }),
    openDiaryEditor: createDiaryEditorOpener({
      ...{ diaries, drafts, client, reporter },
      fetchDaily: today.fetch,
    }),
    /** 나 탭의 일기 회고. */
    diaryStats: diaryStatsOptions(api),
    schedules,
    scheduleEditor: createScheduleEditor({ schedules, client }),
    settings: createSettingsService({
      ...{ push, thisDevice, signOut, reporter },
      updateProfile: profile.update,
    }),
    profileEditing: createProfileEditing(profile, reporter),
    /** 온보딩 입력 화면을 수정 모드로 열 때 넘기는 것. */
    stepEdits: createStepEdits(),
    inquiries: {
      createSender: () => createInquirySender({ inquiries, readDeviceInfo }),
      sentNotice: createSentNotice(),
    },
    /** 다른 계정으로 바뀌거나 로그아웃할 때 부릅니다. */
    stop(): void {
      stopRelocking();
      insight.stop();
      today.stop();
    },
  };
}
