import { ProblemError } from '@/core/api/app-error';
import { type ApiClient, dataOf } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';
import {
  type CalendarMonth,
  firstDayOf,
  isSupportedMonth,
  partsOfDate,
} from '@/core/clock/calendar-date';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import type { CacheStore } from '@/core/storage/cache-store';
import { createSajuResponseCache } from '@/core/storage/saju-response-cache';

type Calendar = components['schemas']['Calendar'];

/** 지원 범위 밖 날짜의 problem code(D41). */
const OUT_OF_RANGE_CODE = 'date.out_of_range';

export type CalendarRepository = ReturnType<typeof createCalendarRepository>;

/** 달 길흉. 캐시 키는 `calendarKey`입니다. */
export function createCalendarRepository(options: {
  api: ApiClient;
  cache: CacheStore;
  reporter: CrashReporter;
}) {
  const { observed, ...cache } = createSajuResponseCache<Calendar>({
    kind: 'calendar',
    ...options,
  });
  return {
    ...cache,

    /** 달력 밖 달(1900-01 등)은 늘 거절되므로, 묻지 않고 server와 같은 오류로 끝냅니다(A44). */
    async fetch(calendarMonth: CalendarMonth): Promise<Calendar> {
      if (!isSupportedMonth(calendarMonth)) throw outOfRangeProblem();
      const { year, month } = partsOfDate(firstDayOf(calendarMonth));
      const path = { year, month };
      return observed(dataOf(options.api.GET('/v1/calendar/{year}/{month}', { params: { path } })));
    },
  };
}

/** 지원 범위 밖이라는 오류인지. 다시 물어도 같은 답이라, 화면은 다시 시도 없이 안내만 그립니다(A44). */
export const isCalendarOutOfRange = (error: unknown): boolean =>
  error instanceof ProblemError && error.code === OUT_OF_RANGE_CODE;

const outOfRangeProblem = () =>
  new ProblemError({ code: OUT_OF_RANGE_CODE, status: 422, fieldErrors: [], traceId: '' });
