import { schedules, schedulesOfToday } from '../../support/schedule-server';

import type { CalendarDate } from '@/core/clock/calendar-date';
import type { WallTime } from '@/core/clock/timezone';
import { inDayOrder, summarizeToday } from '@/features/schedule/model/day-schedules';
import {
  draftOfSchedule,
  isSavable,
  type ScheduleDraft,
  scheduleInputOf,
  schedulePatchOf,
} from '@/features/schedule/model/schedule-draft';

const walk: ScheduleDraft = {
  date: '2026-10-14' as CalendarDate,
  allDay: false,
  time: '08:30',
  isTimeTouched: true,
  title: '산책',
  memo: '',
};

describe('만들기 요청', () => {
  test('시각 일정은 시각을 싣고, 빈 메모는 싣지 않습니다', () => {
    expect(scheduleInputOf(walk)).toEqual({
      date: '2026-10-14',
      allDay: false,
      time: '08:30',
      title: '산책',
    });
  });

  test('하루 종일이면 고른 시각이 있어도 싣지 않습니다', () => {
    expect(scheduleInputOf({ ...walk, allDay: true, memo: '바다' })).toEqual({
      date: '2026-10-14',
      allDay: true,
      title: '산책',
      memo: '바다',
    });
  });
});

describe('고치기 요청', () => {
  const { allDay, morning } = schedules;
  const patchOf = (original: typeof morning, change: Partial<ScheduleDraft>) =>
    schedulePatchOf({ ...draftOfSchedule(original), ...change }, original);

  test('시각을 건드리지 않으면 휠이 맞춘 값이 달라도 보내지 않습니다(A36)', () => {
    expect(patchOf(morning, { time: '09:05', title: '회고' })).toEqual({ title: '회고' });
  });

  test('시각을 고치면 보내고, 원래 시각으로 되돌리면 보내지 않습니다', () => {
    expect(patchOf(morning, { time: '10:00', isTimeTouched: true })).toEqual({ time: '10:00' });
    expect(patchOf(morning, { time: '09:07', isTimeTouched: true })).toBeNull();
  });

  test('하루 종일을 시각 일정으로 바꾸면 시각이 함께 갑니다', () => {
    expect(patchOf(allDay, { allDay: false, time: '18:00' })).toEqual({
      allDay: false,
      time: '18:00',
    });
  });

  test('시각 일정을 하루 종일로 바꾸면 시각은 보내지 않습니다', () => {
    expect(patchOf(morning, { allDay: true })).toEqual({ allDay: true });
  });

  test('날짜를 보내고, 메모를 지우면 빈 글자를 보냅니다', () => {
    const date = '2026-10-15' as CalendarDate;
    expect(patchOf({ ...morning, memo: '자료' }, { date, memo: '' })).toEqual({ date, memo: '' });
  });

  test('바뀐 것이 없으면 null입니다', () => {
    expect(patchOf(morning, {})).toBeNull();
  });
});

test('제목이 비었거나 시각 일정에 시각이 없으면 저장할 수 없습니다', () => {
  const noTime = { ...walk, time: null };
  expect(isSavable(walk)).toBe(true);
  expect(isSavable({ ...walk, title: '' })).toBe(false);
  expect(isSavable(noTime)).toBe(false);
  expect(isSavable({ ...noTime, allDay: true })).toBe(true);
  expect(() => scheduleInputOf(noTime)).toThrow();
  expect(() => schedulePatchOf(noTime, schedules.allDay)).toThrow();
});

test('하루 일정은 하루 종일 먼저, 시각순, 같으면 만든 순서입니다', () => {
  const { allDay, morning, evening } = schedules;
  const later = { ...morning, id: 'later', createdAt: '2026-10-09T00:00:00Z' };
  expect(inDayOrder([evening, later, morning, allDay])).toEqual([allDay, morning, later, evening]);
});

describe('오늘 요약(A35)', () => {
  const at = (hour: number, minute = 0): WallTime => ({
    year: 2026,
    month: 10,
    day: 13,
    hour,
    minute,
  });

  test.each([
    ['남은 첫 일정', at(8), { time: '09:07', title: '팀 주간 회의' }],
    ['지난 것은 건너뜀', at(10), { time: '19:00', title: '요가 수업' }],
    ['같은 분은 아직 다음', at(9, 7), { time: '09:07', title: '팀 주간 회의' }],
    ['다음 분이면 지난 것', at(9, 8), { time: '19:00', title: '요가 수업' }],
  ])('다음 일정: %s', (_, now, expected) => {
    expect(summarizeToday(schedulesOfToday, now)).toEqual({
      status: 'next',
      moreCount: 2,
      ...expected,
    });
  });

  test('시각 일정이 모두 지났으면 하루 종일 일정이 진행 중입니다', () => {
    expect(summarizeToday(schedulesOfToday, at(20))).toEqual({
      status: 'inProgress',
      time: null,
      title: '엄마 생신',
      moreCount: 2,
    });
  });

  test('하루 종일도 없이 모두 지났으면 개수입니다', () => {
    const timed = schedulesOfToday.filter(({ allDay }) => !allDay);
    expect(summarizeToday(timed, at(20))).toEqual({ status: 'allPast', count: 2 });
  });

  test('하나면 나머지는 0이고, 없으면 null입니다', () => {
    expect(summarizeToday([schedules.morning], at(8))).toMatchObject({ moreCount: 0 });
    expect(summarizeToday([], at(8))).toBeNull();
  });
});
