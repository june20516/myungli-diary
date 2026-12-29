import type { ApiClient } from '@/core/api/client';
import type { TokenStore } from '@/core/api/token-store';
import type { AppLocale } from '@/core/l10n/app-locale';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import type { Database } from '@/core/storage/app-database';
import type { DeviceFlags } from '@/core/storage/device-flags';
import { installationId } from '@/core/storage/installation-id';
import { createOnboardingCompleter } from '@/features/onboarding/application/onboarding-completer';
import { createOnboardingInput } from '@/features/onboarding/application/onboarding-input';
import { createBirthChecksRepository } from '@/features/onboarding/data/birth-checks-repository';
import { createCityRepository } from '@/features/onboarding/data/city-repository';
import { createOnboardingDraftStore } from '@/features/onboarding/data/onboarding-draft-store';
import { createPreviewRepository } from '@/features/onboarding/data/preview-repository';

type CompleterOptions = Parameters<typeof createOnboardingCompleter>[0];

/** 온보딩 화면들이 함께 쓰는 것. 로그인하기 전부터 씁니다. */
export function createOnboardingServices(options: {
  api: ApiClient;
  database: Database;
  flags: DeviceFlags;
  tokens: TokenStore;
  reporter: CrashReporter;
  locale: () => AppLocale;
  currentTimezone: () => string;
  account: CompleterOptions['account'];
  refreshEntry: CompleterOptions['refreshEntry'];
}) {
  const { api, database, flags, currentTimezone } = options;
  const anonymous = { api, installationId: () => installationId(flags) };
  const input = createOnboardingInput({ ...options, drafts: createOnboardingDraftStore(database) });
  return {
    input,
    completer: createOnboardingCompleter({ ...options, input }),
    checks: createBirthChecksRepository(anonymous),
    cities: createCityRepository(api),
    previews: createPreviewRepository({ ...anonymous, currentTimezone }),
  };
}
