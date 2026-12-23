import { hashKey, type QueryClient } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { createStore } from 'zustand/vanilla';

import { ScheduleGone, type ScheduleRepository } from '../data/schedule-repository';
import { type ScheduleDraft, scheduleInputOf, schedulePatchOf } from '../model/schedule-draft';

import { refetchSchedulesAround } from './schedule-queries';

import type { components } from '@/core/api/gen/schema';
import type { TokenStore } from '@/core/api/token-store';
import type { CalendarDate } from '@/core/clock/calendar-date';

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
  tokens: Pick<TokenStore, 'subscribe'>;
}) {
  const { schedules, client, tokens } = options;
  /** 처리 중인지. 화면이 저장 단추를 막습니다. */
  const store = createStore<{ isBusy: boolean }>(() => ({ isBusy: false }));
  /**
   * 끝을 확인하지 못한 만들기의 내용과 키. 같은 내용을 다시 저장하면 같은 키로 보내, 응답만 잃었을 때 두 번
   * 만들어지지 않게 합니다.
   */
  let unconfirmed: { content: string; idempotencyKey: string } | null = null;

  // 앞 계정의 키를 다음 계정에 넘기지 않습니다.
  tokens.subscribe((event) => {
    if (event === 'signedOut') unconfirmed = null;
  });

  async function create(draft: ScheduleDraft): Promise<Schedule> {
    const input = scheduleInputOf(draft);
    const content = hashKey([input]);
    if (unconfirmed?.content !== content) {
      unconfirmed = { content, idempotencyKey: randomUUID() };
    }
    const created = await schedules.create(input, unconfirmed.idempotencyKey);
    unconfirmed = null;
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
