// 시간대 자료를 앱에 담습니다. OS 자료는 규칙 변경을 모를 수 있습니다(Android 14의 Asia/Almaty, app A173).
import moment from 'moment-timezone';

import type { DateParts, TimeParts } from '../l10n/date-format';

import { type CalendarDate, calendarDate, partsOfDate } from './calendar-date';

/** 벽시계의 날짜와 시각. */
export type WallTime = DateParts & TimeParts;

/** 기기 시간대를 읽지 못했을 때 쓰는 시간대. */
export const FALLBACK_TIMEZONE = 'Asia/Seoul';

const MS_PER_MINUTE = 60_000;

export const isKnownTimezone = (timezone: string): boolean => moment.tz.zone(timezone) !== null;

/** `instant`를 `timezone`의 벽시계로 바꿉니다. 모르는 시간대면 `RangeError`입니다. */
export function wallTimeIn(instant: Date, timezone: string): WallTime {
  const offset = zoneOf(timezone).utcOffset(instant.getTime());
  const local = new Date(instant.getTime() - offset * MS_PER_MINUTE);
  return {
    year: local.getUTCFullYear(),
    month: local.getUTCMonth() + 1,
    day: local.getUTCDate(),
    hour: local.getUTCHours(),
    minute: local.getUTCMinutes(),
  };
}

/** `instant`가 `timezone`에서 속한 날짜. 모르는 시간대면 `RangeError`입니다. */
export function dateIn(instant: Date, timezone: string): CalendarDate {
  const { year, month, day } = wallTimeIn(instant, timezone);
  return calendarDate(year, month, day);
}

/** `date`의 `timezone` 현지 정오. */
export function noonOf(date: CalendarDate, timezone: string): Date {
  const { year, month, day } = partsOfDate(date);
  const wallNoon = Date.UTC(year, month - 1, day, 12);
  return new Date(wallNoon + zoneOf(timezone).parse(wallNoon) * MS_PER_MINUTE);
}

/**
 * 앞에서부터 보아 처음 아는 시간대를 고릅니다. 없으면 `FALLBACK_TIMEZONE`입니다.
 *
 * `skippedUnknown`은 모르는 이름을 건너뛰었는지입니다. null은 값이 없는 것이라 세지 않습니다.
 */
export function pickKnownTimezone(candidates: readonly (string | null)[]): {
  timezone: string;
  skippedUnknown: boolean;
} {
  const names = candidates.filter((name) => name !== null);
  const known = names.find(isKnownTimezone);
  return { timezone: known ?? FALLBACK_TIMEZONE, skippedUnknown: names[0] !== known };
}

/**
 * 모르는 시간대를 건너뛰었음을 보고하는 오류. 시간대 이름은 싣지 않습니다(D64 ②).
 */
export class UnknownTimezone extends Error {
  override readonly name = 'UnknownTimezone';
}

function zoneOf(timezone: string) {
  const zone = moment.tz.zone(timezone);
  if (zone === null) throw new RangeError('모르는 시간대입니다');
  return zone;
}
