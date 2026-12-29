import {
  notifyManager,
  type Query,
  type QueryClient,
  queryOptions,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useCallback, useSyncExternalStore } from 'react';

import type { ScheduleRepository } from '../data/schedule-repository';
import { inDayOrder } from '../model/day-schedules';

import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';
import { refetchNow } from '@/core/query/query-client';

type Schedule = components['schemas']['Schedule'];

/** 두 날짜를 포함한 기간. 달력은 격자 42일, 오늘 화면은 하루입니다. */
export interface ScheduleRange {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

const QUERY_KEY = 'schedules';

const isOneDay = ({ from, to }: ScheduleRange) => from === to;
const oneDay = (date: CalendarDate): ScheduleRange => ({ from: date, to: date });

/**
 * 기간의 일정(A34). 메모리에만 둡니다.
 * 여러 날의 기간은 보는 화면이 없어도 남아 오프라인에서도 보입니다. 하루는 보는 동안만 두어 지난 날이 쌓이지 않습니다.
 */
export const schedulesOptions = (schedules: ScheduleRepository, range: ScheduleRange) =>
  queryOptions({
    queryKey: [QUERY_KEY, range] as const,
    queryFn: () => schedules.list(range.from, range.to),
    gcTime: isOneDay(range) ? 0 : Infinity,
  });

/** `dates` 가운데 하나라도 품은 기간을 다시 받습니다. 실패해도 받아 둔 목록은 남습니다. */
export const refetchSchedulesAround = (
  client: QueryClient,
  dates: readonly CalendarDate[],
): Promise<void> =>
  refetchNow(
    client,
    heldQueries(client).filter((query) => dates.some((date) => includesDate(rangeOf(query), date))),
  );

/**
 * 하루의 일정(`day-sheet` 목록), 하루 종일 먼저 시각순.
 *
 * 그날을 품은 격자를 들고 있거나 받는 중이면 따로 묻지 않고 거기서 고릅니다. 격자가 없거나 받지 못했으면 하루만 받습니다.
 */
export function useSchedulesOn(schedules: ScheduleRepository, date: CalendarDate) {
  const range = useHeldGrid(date) ?? oneDay(date);
  return useQuery({
    ...schedulesOptions(schedules, range),
    select: useCallback(
      (items: Schedule[]) => inDayOrder(items.filter((schedule) => schedule.date === date)),
      [date],
    ),
  });
}

/** `date`를 품고, 값이 있거나 받는 중인 여러 날의 기간. */
function useHeldGrid(date: CalendarDate): ScheduleRange | undefined {
  const client = useQueryClient();
  return useSyncExternalStore(
    useCallback(
      // 다른 화면을 그리는 중에 온 알림이 그 자리에서 다시 그리게 하지 않게 모읍니다.
      (onChange: () => void) =>
        client.getQueryCache().subscribe(notifyManager.batchCalls(onChange)),
      [client],
    ),
    () =>
      heldQueries(client)
        .filter(({ state }) => state.data !== undefined || state.status !== 'error')
        .map(rangeOf)
        .find((range) => !isOneDay(range) && includesDate(range, date)),
  );
}

const heldQueries = (client: QueryClient): Query[] =>
  client.getQueryCache().findAll({ queryKey: [QUERY_KEY] });

const rangeOf = ({ queryKey }: Query): ScheduleRange => queryKey[1] as ScheduleRange;

const includesDate = ({ from, to }: ScheduleRange, date: CalendarDate): boolean =>
  from <= date && date <= to;
