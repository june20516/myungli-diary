import { type CalendarDate, isSupportedDate, parseCalendarDate } from '../clock/calendar-date';

import { pathOf, type ScreenId } from './ia';

/** 경로의 query 값. 같은 이름이 여러 번 오면 배열입니다. */
export type QueryValue = string | string[] | undefined;

/** 화면을 그 날로 여는 경로. 화면은 `dateOfQuery`로 읽습니다. */
export const datedPathOf = (screenId: ScreenId, date: CalendarDate): string =>
  `${pathOf(screenId)}?date=${date}`;

/** 화면을 일기 한 편으로 여는 경로(A67). */
export const diaryPathOf = (screenId: ScreenId, diaryId: string): string =>
  `${pathOf(screenId)}?id=${encodeURIComponent(diaryId)}`;

/** 일정 하나를 고치는 경로. 일정은 `ScheduleEditor.handOver`로 넘깁니다. */
export const schedulePathOf = (scheduleId: string): string =>
  `${pathOf('event-edit')}?id=${encodeURIComponent(scheduleId)}`;

/** 그 태그가 붙은 일기를 모아 보는 화면의 경로. */
export const taggedPathOf = (tag: string): string =>
  `${pathOf('tag-diary')}?tag=${encodeURIComponent(tag)}`;

/** 온보딩 입력 화면을 저장된 값을 고치는 모드로 여는 경로(A19). */
export const editModePathOf = (screenId: ScreenId): string => `${pathOf(screenId)}?mode=edit`;

/** 사주 표를 만세력과 대운 탭으로 여는 경로(A117). */
export const luckChartPath = (): string => `${pathOf('saju-chart')}?tab=luck`;

export const isLuckTabQuery = (tab: QueryValue): boolean => firstOf(tab) === 'luck';

/** `date` query를 읽습니다. 없거나 형식, 지원 범위(D41)가 틀리면 null이고, 화면은 오늘로 엽니다. */
export function dateOfQuery(value: QueryValue): CalendarDate | null {
  const date = parseCalendarDate(firstOf(value) ?? '');
  return date !== null && isSupportedDate(date) ? date : null;
}

export const firstOf = (value: QueryValue): string | undefined =>
  Array.isArray(value) ? value[0] : value;
