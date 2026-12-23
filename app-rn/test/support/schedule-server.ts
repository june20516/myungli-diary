import { jsonResponse, pathOfRequest, problemResponse } from './fake-server';

import { FakeProblem } from '@/core/api/fake/fake-problem';
import { createFakeScheduleStore } from '@/core/api/fake/fake-schedule-store';
import type { components } from '@/core/api/gen/schema';

type Schedule = components['schemas']['Schedule'];

const createdAt = '2026-10-01T00:00:00Z';
const scheduleOf = (
  schedule: Pick<Schedule, 'id' | 'date' | 'title'> & { time?: string },
): Schedule => ({
  ...schedule,
  allDay: schedule.time === undefined,
  createdAt,
  updatedAt: createdAt,
});

export const schedules = {
  allDay: scheduleOf({ id: 'all-day', date: '2026-10-13', title: '엄마 생신' }),
  morning: scheduleOf({ id: 'morning', date: '2026-10-13', title: '팀 주간 회의', time: '09:07' }),
  evening: scheduleOf({ id: 'evening', date: '2026-10-13', title: '요가 수업', time: '19:00' }),
  dentist: scheduleOf({ id: 'dentist', date: '2026-10-20', title: '치과', time: '15:00' }),
} satisfies Record<string, Schedule>;

/** 오늘(2026-10-13)의 일정. */
export const schedulesOfToday: readonly Schedule[] = [
  schedules.allDay,
  schedules.morning,
  schedules.evening,
];

/**
 * 일정을 담고 답하는 server. `intercept`가 답을 주면 그것으로 답합니다. 기다렸다가 null을 주면 물은 때가 아니라
 * 물었을 때의 내용으로 늦게 답합니다.
 */
export function createScheduleServer() {
  const store = createFakeScheduleStore(Object.values(schedules), () => new Date(createdAt));
  const server = {
    store,
    intercept: (_: Request): Response | null | Promise<Response | null> => null,
    async answer(request: Request): Promise<Response> {
      const answered = await answerOf(request);
      return (await server.intercept(request)) ?? answered;
    },
  };

  async function answerOf(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const id = pathOfRequest(request).split('/')[3] ?? '';
    const body = async () => (await request.clone().json()) as unknown;
    try {
      switch (request.method) {
        case 'GET':
          return jsonResponse(store.list(url.searchParams));
        case 'POST':
          return jsonResponse(
            store.create(await body(), request.headers.get('Idempotency-Key')),
            201,
          );
        case 'PATCH':
          return jsonResponse(store.update(id, await body()));
        default:
          store.remove(id);
          return new Response(null, { status: 204 });
      }
    } catch (error) {
      if (error instanceof FakeProblem) return problemResponse(error.status, error.code);
      throw error;
    }
  }
  return server;
}
