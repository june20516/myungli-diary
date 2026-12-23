import type { DailyRepository } from '../data/daily-repository';

import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';
import { supportedLanguageOf } from '@/core/l10n/app-locale';
import type { SajuSource } from '@/core/query/saju-queries';
import { dailyKey } from '@/core/storage/cache-store';
import { sajuFingerprint } from '@/core/storage/saju-fingerprint';

type Daily = components['schemas']['Daily'];

/**
 * 하루의 응답(A24). 탭을 오가도 메모리에 남습니다.
 * `reactionEpoch`는 반응이 server에서 확인된 횟수로, 응답이 어느 반응까지 아는지 가립니다(A25).
 */
export const dailySource = (
  repository: DailyRepository,
  date: CalendarDate,
  reactionEpoch: () => number,
): SajuSource<Daily> => ({
  queryKey: ['daily', date],
  cacheKeyOf: async (profile) =>
    dailyKey({
      fingerprint: await sajuFingerprint(profile),
      language: supportedLanguageOf(profile.language),
      date,
    }),
  fetch: () => repository.fetch(date),
  cached: repository.cached,
  store: repository.store,
  epoch: reactionEpoch,
  keepInMemory: true,
});
