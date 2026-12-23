import moment from 'moment-timezone';

import engineTimeBasisCases from '../../fixtures/engine_time_basis_cases.json';

import type { CalendarDate } from '@/core/clock/calendar-date';
import dstTable from '@/features/calc-basis/gen/dst-periods.json';
import {
  longitudeDegreesText,
  type TimeBasis,
  timeBasisOf,
} from '@/features/calc-basis/model/time-basis';

interface EngineCase extends TimeBasis {
  note: string;
  timezone: string;
  date: CalendarDate;
  time: string | null;
}

const birthTime = (value: string | null) =>
  value === null ? { status: 'unknown' as const } : { status: 'known' as const, value };

const basisOf = (timezone: string, date: string, time: string | null, cityLongitude?: number) =>
  timeBasisOf({
    timezone,
    solarDate: date as CalendarDate,
    time: birthTime(time),
    ...(cityLongitude !== undefined && { cityLongitude }),
  });

const engineCases = engineTimeBasisCases as EngineCase[];

test('엔진 기준값이 비어 있지 않습니다', () => {
  expect(engineCases.length).toBeGreaterThanOrEqual(40);
});

test.each(engineCases)(
  '엔진과 같습니다: $timezone $date $time ($note)',
  ({ timezone, date, time, longitude, correctionMinutes, daylightSavingMinutes }) => {
    expect(basisOf(timezone, date, time)).toEqual({
      longitude,
      correctionMinutes,
      daylightSavingMinutes,
    });
  },
);

test('도시를 골랐으면 그 경도입니다', () => {
  expect(basisOf('Asia/Tokyo', '1990-05-05', '08:00', 139.69)).toEqual({
    longitude: 139.69,
    correctionMinutes: 19,
    daylightSavingMinutes: 0,
  });
});

test('보정 분의 .5는 0에서 먼 쪽으로 반올림합니다', () => {
  expect(basisOf('Asia/Tokyo', '1990-05-05', '08:00', 134.875).correctionMinutes).toBe(-1);
  expect(basisOf('Asia/Tokyo', '1990-05-05', '08:00', 135.125).correctionMinutes).toBe(1);
  expect(Object.is(basisOf('Asia/Tokyo', '1990-05-05', '08:00', 134.99).correctionMinutes, 0)).toBe(
    true,
  );
});

// 엔진: 1908-04-01 전 서울은 지방 평균시(+8:27:52)라 127.5도까지 2분입니다.
test('표준시가 생기기 전의 서울도 엔진과 같습니다', () => {
  expect(basisOf('Asia/Seoul', '1907-06-01', null)).toEqual({
    longitude: 127.5,
    correctionMinutes: 2,
    daylightSavingMinutes: 0,
  });
});

test('모르는 시간대와 틀린 시각은 던집니다', () => {
  expect(() => basisOf('Mars/Olympus', '1990-05-05', '08:00')).toThrow(RangeError);
  expect(() => basisOf('Asia/Seoul', '1990-05-05', '24:00')).toThrow(RangeError);
});

// 다르면 `tool/timezone/gen_dst_periods.py`로 표를 다시 만듭니다. tzdata의 `2026.6`이 `2026f`입니다.
test('서머타임 표와 moment 자료의 판이 같습니다', () => {
  const [year, release] = dstTable.tzdata.split('.') as [string, string];
  const letter = String.fromCharCode('a'.charCodeAt(0) + Number(release) - 1);
  expect(moment.tz.dataVersion).toBe(`${year}${letter}`);
});

test.each([
  [127.5, '127.5'],
  [135, '135'],
  [-75, '75'],
  [139.6917, '139.69'],
])('경도 %p의 글자는 %p입니다', (longitude, text) => {
  expect(longitudeDegreesText(longitude)).toBe(text);
});
