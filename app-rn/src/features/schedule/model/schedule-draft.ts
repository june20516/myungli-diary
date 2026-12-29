import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';
import type { TimeParts } from '@/core/l10n/date-format';

type Schemas = components['schemas'];
type Schedule = Schemas['Schedule'];

/** 일정 편집 화면의 입력. */
export interface ScheduleDraft {
  readonly date: CalendarDate;
  readonly allDay: boolean;
  /** `HH:MM`(프로필 시간대의 벽시계, A35). 하루 종일이면 쓰지 않습니다. 아직 고르지 않았으면 null입니다. */
  readonly time: string | null;
  /**
   * 사용자가 시각을 고쳤는지. 휠은 5분 단위라 불러온 시각을 맞춰 보이지만, 건드리지 않았으면 보내지 않아
   * 원래 시각이 남습니다(A36).
   */
  readonly isTimeTouched: boolean;
  readonly title: string;
  readonly memo: string;
}

export const draftOfSchedule = (schedule: Schedule): ScheduleDraft => ({
  date: schedule.date as CalendarDate,
  allDay: schedule.allDay,
  time: schedule.time ?? null,
  isTimeTouched: false,
  title: schedule.title,
  memo: schedule.memo ?? '',
});

/** 저장할 수 있는지. 제목이 있고, 하루 종일이 아니면 시각도 있어야 합니다. 화면이 저장 단추를 이 값으로 막습니다. */
export const isSavable = ({ title, allDay, time }: ScheduleDraft): boolean =>
  title !== '' && (allDay || time !== null);

/** 만들기 요청. 저장할 수 없는 입력이면 던집니다. */
export function scheduleInputOf(draft: ScheduleDraft): Schemas['ScheduleInput'] {
  assertSavable(draft);
  const { date, allDay, time, title, memo } = draft;
  return {
    date,
    allDay,
    ...(!allDay && time !== null && { time }),
    title,
    ...(memo !== '' && { memo }),
  };
}

/**
 * 고치기 요청. 바뀐 필드만 담고, 바뀐 것이 없으면 null입니다.
 * 메모를 지우면 빈 글자를 보냅니다. 하루 종일로 바꾸면 server가 시각을 지웁니다.
 */
export function schedulePatchOf(
  draft: ScheduleDraft,
  original: Schedule,
): Schemas['SchedulePatch'] | null {
  assertSavable(draft);
  const { date, allDay, time, isTimeTouched, title, memo } = draft;
  const isTimeChanged =
    !allDay && (original.allDay || (isTimeTouched && time !== (original.time ?? null)));
  const patch: Schemas['SchedulePatch'] = {
    ...(date !== original.date && { date }),
    ...(allDay !== original.allDay && { allDay }),
    ...(isTimeChanged && time !== null && { time }),
    ...(title !== original.title && { title }),
    ...(memo !== (original.memo ?? '') && { memo }),
  };
  return Object.keys(patch).length === 0 ? null : patch;
}

function assertSavable(draft: ScheduleDraft): void {
  if (!isSavable(draft)) throw new Error('저장할 수 없는 일정입니다(제목이나 시각 없음)');
}

/** `HH:MM`을 휠의 값으로 바꿉니다. 분은 휠의 간격에 맞춰 내립니다(A36). */
export function timePartsOf(time: string, minuteStep: number): TimeParts {
  const [hour = 0, minute = 0] = time.split(':').map(Number);
  return { hour, minute: minute - (minute % minuteStep) };
}

export const timeTextOf = ({ hour, minute }: TimeParts): string =>
  [hour, minute].map((part) => String(part).padStart(2, '0')).join(':');
