import type { QueryClient } from '@tanstack/react-query';
import { createStore } from 'zustand/vanilla';

import { ScheduleGone, type ScheduleRepository } from '../data/schedule-repository';
import { type ScheduleDraft, scheduleInputOf, schedulePatchOf } from '../model/schedule-draft';

import { refetchSchedulesAround } from './schedule-queries';

import type { components } from '@/core/api/gen/schema';
import { createIdempotencyKeys } from '@/core/api/idempotency-keys';
import type { CalendarDate } from '@/core/clock/calendar-date';

export { ScheduleGone };

type Schedule = components['schemas']['Schedule'];

export type ScheduleEditor = ReturnType<typeof createScheduleEditor>;

/**
 * 일정 만들기, 고치기, 지우기. 온라인에서만 저장하고 대기열에 두지 않습니다(D47 ②).
 *
 * 끝나면 바뀐 날짜를 품은 기간을 다시 받습니다. 일정이 이미 없으면 다시 받은 뒤 `ScheduleGone`을 던집니다(A41).
 */
export function createScheduleEditor(options: {
  schedules: ScheduleRepository;
  client: QueryClient;
}) {
  const { schedules, client } = options;
  /** 처리 중인지. 화면이 저장 단추를 막습니다. */
  const store = createStore<{ isBusy: boolean }>(() => ({ isBusy: false }));
  const idempotency = createIdempotencyKeys();

  let handedOver: Schedule | null = null;

  async function create(draft: ScheduleDraft): Promise<Schedule> {
    const input = scheduleInputOf(draft);
    const created = await schedules.create(input, idempotency.keyOf(input));
    idempotency.forget();
    return created;
  }

  /** 저장한 일정을 돌려줍니다. 지웠으면 null입니다. */
  async function run(
    action: () => Promise<Schedule | null>,
    original?: Schedule,
  ): Promise<Schedule | null> {
    store.setState({ isBusy: true });
    try {
      const saved = await action();
      await refetchAround(original, saved);
      return saved;
    } catch (error) {
      if (error instanceof ScheduleGone) await refetchAround(original);
      throw error;
    } finally {
      store.setState({ isBusy: false });
    }
  }

  const refetchAround = (...changed: (Schedule | null | undefined)[]): Promise<void> =>
    refetchSchedulesAround(
      client,
      changed.flatMap((schedule) => (schedule ? [schedule.date as CalendarDate] : [])),
    );

  return {
    store,

    /** 고칠 일정을 편집 화면에 넘깁니다. 경로에는 id만 싣고(`schedulePathOf`), 제목과 메모는 남기지 않습니다. */
    handOver(schedule: Schedule): void {
      handedOver = schedule;
    },

    /** 넘겨받은 일정. 경로로 바로 열었거나 앱을 다시 켰으면 없습니다. */
    received: (id: string | undefined): Schedule | undefined =>
      handedOver?.id === id ? (handedOver ?? undefined) : undefined,

    /** `original`이 있으면 바뀐 것만 고치고, 없으면 만듭니다. 처리 중이면 무시하고 null입니다. */
    async save(draft: ScheduleDraft, original?: Schedule): Promise<Schedule | null> {
      if (store.getState().isBusy) return null;
      if (!original) return run(() => create(draft));
      const patch = schedulePatchOf(draft, original);
      if (!patch) return original;
      return run(() => schedules.update(original.id, patch), original);
    },

    /** 지웠으면 true, 처리 중이라 무시했으면 false입니다. */
    async delete(schedule: Schedule): Promise<boolean> {
      if (store.getState().isBusy) return false;
      await run(async () => {
        await schedules.delete(schedule.id);
        return null;
      }, schedule);
      return true;
    },
  };
}
