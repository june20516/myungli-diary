import { ProblemError } from '@/core/api/app-error';
import { type ApiClient, dataOf } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';

type Schemas = components['schemas'];
type Schedule = Schemas['Schedule'];

/** 고치거나 지우려던 일정이 이미 없습니다(A41). 화면은 목록을 다시 받은 뒤 닫습니다. */
export class ScheduleGone extends Error {
  override readonly name = 'ScheduleGone';
}

export type ScheduleRepository = ReturnType<typeof createScheduleRepository>;

/** 일정. 기기에 저장하지 않습니다(A5, A34). */
export const createScheduleRepository = (api: ApiClient) => ({
  /** 두 날짜를 포함한 기간의 일정. 62일을 넘으면 422 `range.too_long`입니다. */
  async list(from: CalendarDate, to: CalendarDate): Promise<Schedule[]> {
    const { items } = await dataOf(api.GET('/v1/schedules', { params: { query: { from, to } } }));
    return items;
  },

  /** `idempotencyKey`는 사용자 동작마다 하나이고, 같은 내용을 다시 보낼 때 같은 값을 씁니다. */
  create: (input: Schemas['ScheduleInput'], idempotencyKey: string): Promise<Schedule> =>
    dataOf(
      api.POST('/v1/schedules', {
        params: { header: { 'Idempotency-Key': idempotencyKey } },
        body: input,
      }),
    ),

  /** 담은 필드만 바꿉니다. */
  update: (id: string, patch: Schemas['SchedulePatch']): Promise<Schedule> =>
    dataOf(api.PATCH('/v1/schedules/{id}', { params: { path: { id } }, body: patch })).catch(
      throwIfGone,
    ),

  async delete(id: string): Promise<void> {
    await api.DELETE('/v1/schedules/{id}', { params: { path: { id } } }).catch(throwIfGone);
  },
});

/** code가 다른 404는 일정이 없어진 것이 아니라 그대로 던집니다. */
function throwIfGone(error: unknown): never {
  if (
    error instanceof ProblemError &&
    error.status === 404 &&
    error.code === 'schedule.not_found'
  ) {
    throw new ScheduleGone();
  }
  throw error;
}
