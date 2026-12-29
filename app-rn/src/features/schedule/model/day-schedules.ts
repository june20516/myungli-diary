import type { components } from '@/core/api/gen/schema';
import type { WallTime } from '@/core/clock/timezone';
import { formatTime24 } from '@/core/l10n/date-format';

type Schedule = components['schemas']['Schedule'];

/** 하루 일정의 순서. 하루 종일이 먼저이고, 시각순, 같으면 만든 순서입니다. */
export const inDayOrder = (schedules: readonly Schedule[]): Schedule[] =>
  [...schedules].sort(
    (a, b) =>
      Number(b.allDay) - Number(a.allDay) ||
      compareText(a.time ?? '', b.time ?? '') ||
      Date.parse(a.createdAt) - Date.parse(b.createdAt),
  );

/** 오늘 화면의 일정 한 줄(`today.event.summary`, A35). */
export type TodayScheduleSummary =
  | {
      /** 지금부터 첫 일정이면 `next`, 남은 시각 일정 없이 하루 종일 일정이 있으면 `inProgress`입니다. */
      readonly status: 'next' | 'inProgress';
      /** 하루 종일이면 null입니다. */
      readonly time: string | null;
      readonly title: string;
      /** 나머지 오늘 일정의 수. */
      readonly moreCount: number;
    }
  /** 시각 일정이 모두 지났고 하루 종일 일정도 없습니다. */
  | { readonly status: 'allPast'; readonly count: number };

/** `now`는 프로필 시간대의 벽시계입니다. 지금과 같은 분의 일정은 아직 다음 일정입니다. 일정이 없으면 null입니다. */
export function summarizeToday(
  schedules: readonly Schedule[],
  now: WallTime,
): TodayScheduleSummary | null {
  if (schedules.length === 0) return null;
  const moreCount = schedules.length - 1;
  const nowText = formatTime24(now);
  const [next] = schedules
    .flatMap(({ allDay, time, title }) =>
      !allDay && time !== undefined && time >= nowText ? [{ time, title }] : [],
    )
    .sort((a, b) => compareText(a.time, b.time));
  if (next) return { status: 'next', ...next, moreCount };

  const allDay = schedules.find((schedule) => schedule.allDay);
  if (allDay) return { status: 'inProgress', time: null, title: allDay.title, moreCount };
  return { status: 'allPast', count: schedules.length };
}

const compareText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
