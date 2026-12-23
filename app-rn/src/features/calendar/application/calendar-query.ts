import type { QueryClient } from '@tanstack/react-query';

import type { CalendarRepository } from '../data/calendar-repository';

import type { components } from '@/core/api/gen/schema';
import {
  addMonths,
  type CalendarDate,
  type CalendarMonth,
  firstDayOf,
  isSupportedMonth,
  partsOfDate,
} from '@/core/clock/calendar-date';
import { supportedLanguageOf } from '@/core/l10n/app-locale';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import { reportError } from '@/core/platform/crash-reporter';
import type { SajuQueries, SajuSource, SajuView } from '@/core/query/saju-queries';
import { calendarKey } from '@/core/storage/cache-store';
import { sajuFingerprint } from '@/core/storage/saju-fingerprint';

type Calendar = components['schemas']['Calendar'];
type CalendarDay = components['schemas']['CalendarDay'];

const QUERY_KEY = 'calendar';

export type CalendarMonths = ReturnType<typeof createCalendarMonths>;

/** 달마다 따로 받는 달 길흉(A32). 늦게 온 응답이 다른 달을 바꾸지 않습니다. */
export function createCalendarMonths(options: {
  client: QueryClient;
  queries: SajuQueries;
  repository: CalendarRepository;
  reporter: CrashReporter;
}) {
  const { client, queries, repository, reporter } = options;
  /** 잠긴 달을 정리한 횟수. */
  let unlockCount = 0;

  function sourceOf(month: CalendarMonth): SajuSource<Calendar> {
    let startedAt = unlockCount;
    return {
      queryKey: [QUERY_KEY, month],
      cacheKeyOf: async (profile) => {
        const { year, month: monthNumber } = partsOfDate(firstDayOf(month));
        return calendarKey({
          fingerprint: await sajuFingerprint(profile),
          language: supportedLanguageOf(profile.language),
          year,
          month: monthNumber,
        });
      },
      fetch: () => {
        startedAt = unlockCount;
        return repository.fetch(month);
      },
      cached: repository.cached,
      store: async (key, calendar) => {
        // 정리하기 전에 떠난 요청의 잠긴 응답이 지운 달을 다시 쓰지 않게 합니다.
        if (calendar.evidenceAccess === 'locked' && startedAt !== unlockCount) return;
        await repository.store(key, calendar);
      },
    };
  }

  return {
    sourceOf,
    optionsOf: (month: CalendarMonth) => queries.optionsOf(sourceOf(month)),

    /**
     * 근거 열람 권한이 생긴 뒤 부릅니다. 잠긴 채 저장한 달을 지우고, 받는 중이거나 잠긴 채 보이는 달을 다시 받습니다.
     * 이미 열린 달은 건드리지 않아 여러 번 불러도 됩니다. 실패는 잠금 해제를 막지 않게 보고만 합니다.
     */
    async forgetLocked(): Promise<void> {
      unlockCount += 1;
      try {
        await repository.dropLocked();
      } catch (error) {
        reportError(reporter, error);
        return;
      }
      await queries.restart(({ queryKey, state }) => {
        const view = state.data as SajuView<Calendar> | undefined;
        return (
          queryKey[0] === QUERY_KEY &&
          (state.fetchStatus === 'fetching' || view?.response.evidenceAccess === 'locked')
        );
      });
    },

    /** 달을 받지 못해 오류로 남은 것을 버립니다. 화면이 그 달을 열 때 다시 받습니다. */
    dropFailed(month: CalendarMonth): void {
      client.removeQueries({
        queryKey: [QUERY_KEY, month],
        predicate: ({ state }) => state.status === 'error',
      });
    },
  };
}

/** 미리 받아 둘 앞뒤 한 달. 달력 밖 달은 뺍니다(A44). */
export const neighborMonthsOf = (visible: CalendarMonth): CalendarMonth[] =>
  [addMonths(visible, -1), addMonths(visible, 1)].filter(isSupportedMonth);

/** 달 응답에서 하루를 고릅니다. 없으면 계약과 다른 응답입니다. */
export function calendarDayOf(calendar: Calendar, date: CalendarDate): CalendarDay {
  const day = calendar.days.find((candidate) => candidate.date === date);
  if (!day) throw new Error('달 길흉 응답에 그 날이 없습니다');
  return day;
}
