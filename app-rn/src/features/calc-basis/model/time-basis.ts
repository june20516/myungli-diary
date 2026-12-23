import moment from 'moment-timezone';

import dstTable from '../gen/dst-periods.json';

import type { components } from '@/core/api/gen/schema';
import { type CalendarDate, partsOfDate } from '@/core/clock/calendar-date';

type BirthTime = components['schemas']['BirthTime'];
type Zone = NonNullable<ReturnType<typeof moment.tz.zone>>;

const SEOUL = 'Asia/Seoul';
const SEOUL_LONGITUDE = 127.5;

const DEGREES_PER_HOUR = 15;
const MINUTES_PER_DEGREE = 4;
const MINUTES_PER_HOUR = 60;
const MS_PER_MINUTE = 60_000;

/** 태어난 시각을 모를 때 쓰는 시각(엔진 `UNKNOWN_TIME_FALLBACK`). */
const UNKNOWN_TIME = '12:00';

/** 출생 시각을 경도로 보정하는 기준(A28). */
export interface TimeBasis {
  /** 기준 경도(도). 동경이 양수입니다. */
  readonly longitude: number;
  /** 표준 자오선에서의 보정 분. 양수면 더하고 음수면 뺍니다. */
  readonly correctionMinutes: number;
  /** 태어난 때의 서머타임 분. 실제 벽시계와의 차이는 보정 분에서 이 값을 더 뺀 것입니다(A31). */
  readonly daylightSavingMinutes: number;
}

/**
 * 출생 입력의 경도 보정 기준. 엔진 `resolve_birth_moment`와 같은 규칙입니다.
 *
 * `cityLongitude`가 없으면 대표 경도를 씁니다. 모르는 시간대나 틀린 시각이면 `RangeError`입니다.
 */
export function timeBasisOf(birth: {
  timezone: string;
  solarDate: CalendarDate;
  time: BirthTime;
  cityLongitude?: number;
}): TimeBasis {
  const { timezone, solarDate, time, cityLongitude } = birth;
  const zone = moment.tz.zone(timezone);
  if (!zone) throw new RangeError('모르는 시간대입니다');

  const utcMinutes = utcMinutesOf(zone, wallMinutesOf(solarDate, time));
  const offsetMinutes = -zone.utcOffset(utcMinutes * MS_PER_MINUTE);
  const daylightSavingMinutes = dstMinutesAt(timezone, utcMinutes);
  const standardOffsetHours = (offsetMinutes - daylightSavingMinutes) / MINUTES_PER_HOUR;
  const standardMeridian = standardOffsetHours * DEGREES_PER_HOUR + 0;
  const longitude = cityLongitude ?? (timezone === SEOUL ? SEOUL_LONGITUDE : standardMeridian);
  return {
    longitude,
    correctionMinutes: roundHalfAway((longitude - standardMeridian) * MINUTES_PER_DEGREE),
    daylightSavingMinutes,
  };
}

/** 경도 숫자. 부호를 빼고 소수 둘째 자리까지 쓰며, 뒤의 0은 지웁니다(`127.5`, `135`). */
export const longitudeDegreesText = (longitude: number): string =>
  String(Number(Math.abs(longitude).toFixed(2)));

function wallMinutesOf(date: CalendarDate, time: BirthTime): number {
  const value = time.status === 'unknown' ? UNKNOWN_TIME : (time.value ?? '');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new RangeError('HH:MM 형식이 아닙니다');
  const [hour, minute] = value.split(':').map(Number) as [number, number];
  const { year, month, day } = partsOfDate(date);
  return Date.UTC(year, month - 1, day, hour, minute) / MS_PER_MINUTE;
}

/**
 * 벽시계를 UTC로 바꿉니다. 엔진(`fold=0`)과 같게, 두 번 있는 시각은 앞의 것이고 없는 시각은 전환 전 오프셋으로 봅니다.
 */
function utcMinutesOf(zone: Zone, wallMinutes: number): number {
  const index = zone.offsets.findIndex((_, i) => {
    const until = zone.untils[i];
    if (until === undefined || zone.offsets[i + 1] === undefined) return true;
    const latestOffset = Math.max(eastOffset(zone, i), eastOffset(zone, i + 1));
    return wallMinutes < until / MS_PER_MINUTE + latestOffset;
  });
  return wallMinutes - eastOffset(zone, index);
}

/** `untils[index]`까지의 UTC 오프셋(분). moment는 서쪽을 양수로 적습니다. */
const eastOffset = (zone: Zone, index: number): number => -(zone.offsets[index] ?? 0);

/** 그때의 서머타임 분(엔진 zoneinfo `dst()`). 서머타임이 아니면 0입니다. */
function dstMinutesAt(timezone: string, utcMinutes: number): number {
  const index = (dstTable.zones as Partial<Record<string, number>>)[timezone];
  const periods = index === undefined ? [] : (dstTable.periods[index] ?? []);
  let current = 0;
  for (let i = 0; i < periods.length; i += 2) {
    const [startsAt = Infinity, minutes = 0] = periods.slice(i, i + 2);
    if (utcMinutes < startsAt) break;
    current = minutes;
  }
  return current;
}

/** .5를 0에서 먼 쪽으로 반올림합니다. `Math.round`는 음수의 .5를 0 쪽으로 올립니다. */
const roundHalfAway = (value: number): number => {
  const rounded = Math.round(Math.abs(value));
  return value < 0 && rounded !== 0 ? -rounded : rounded;
};
