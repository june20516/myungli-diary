import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { advanceTime, DesignHarness, setFontScale } from '../../../support/design-harness';
import { scrollWheel, wheelCount, wheelOf, wheelValue } from '../../../support/wheel';

import { type CalendarDate, calendarDate } from '@/core/clock/calendar-date';
import {
  type BirthDate,
  BirthDatePicker,
  isSupportedBirthDate,
  monthAt,
  monthIndexOf,
  type SolarConfirm,
  SolarDatePicker,
} from '@/design/components/input/date-picker';
import { haptics } from '@/design/interaction/haptics';

const YEAR = 'date-picker-year';
const MONTH = 'date-picker-month';
const DAY = 'date-picker-day';

const birth = (changed: Partial<BirthDate> = {}): BirthDate => ({
  calendar: 'solar',
  year: 1990,
  month: 3,
  day: 15,
  isLeapMonth: false,
  ...changed,
});

const onChange = jest.fn();
let vibrate: jest.SpyInstance;
beforeEach(() => {
  jest.useFakeTimers();
  setFontScale(1);
  onChange.mockClear();
  vibrate = jest.spyOn(haptics, 'selection').mockImplementation(() => undefined);
  vibrate.mockClear();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('월 휠의 칸', () => {
  test('윤달이 없으면 칸 다음 수가 달입니다', () => {
    expect(monthAt(0)).toEqual({ month: 1, isLeap: false });
    expect(monthAt(11)).toEqual({ month: 12, isLeap: false });
    expect(monthIndexOf({ month: 7, isLeap: false })).toBe(6);
  });

  test('윤4월은 4월 다음 칸이고 그 뒤는 한 칸씩 밀립니다', () => {
    expect(monthAt(3, 4)).toEqual({ month: 4, isLeap: false });
    expect(monthAt(4, 4)).toEqual({ month: 4, isLeap: true });
    expect(monthAt(5, 4)).toEqual({ month: 5, isLeap: false });
    for (let index = 0; index < 13; index += 1) {
      expect(monthIndexOf(monthAt(index, 4), 4)).toBe(index);
    }
  });

  test('윤12월은 마지막 칸입니다', () => {
    expect(monthAt(12, 12)).toEqual({ month: 12, isLeap: true });
    expect(monthIndexOf({ month: 12, isLeap: true }, 12)).toBe(12);
  });
});

test.each([
  ['양력 1900-01-30', birth({ year: 1900, month: 1, day: 30 }), false],
  ['양력 1900-01-31', birth({ year: 1900, month: 1, day: 31 }), true],
  ['양력 2099-12-31', birth({ year: 2099, month: 12, day: 31 }), true],
  ['양력 1899년', birth({ year: 1899 }), false],
  ['음력 1900-01-01', birth({ calendar: 'lunar', year: 1900, month: 1, day: 1 }), true],
  ['음력 2100년', birth({ calendar: 'lunar', year: 2100 }), false],
])('지원 범위: %s', (_, date, isSupported) => {
  expect(isSupportedBirthDate(date)).toBe(isSupported);
});

describe('생일', () => {
  function Host({
    initial,
    ...props
  }: {
    initial: BirthDate;
    leapMonth?: number;
    solarConfirm?: SolarConfirm;
  }) {
    const [value, setValue] = useState(initial);
    return (
      <DesignHarness>
        <BirthDatePicker
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
          {...props}
        />
      </DesignHarness>
    );
  }
  type Options = Omit<Parameters<typeof Host>[0], 'initial'>;
  const show = (value: Partial<BirthDate> = {}, options: Options = {}) =>
    render(<Host initial={birth(value)} {...options} />);

  test('1900년부터 2099년까지이고 고른 날짜에서 열립니다', async () => {
    await show();
    expect([YEAR, MONTH, DAY].map(wheelCount)).toEqual([200, 12, 31]);
    expect([YEAR, MONTH, DAY].map(wheelValue)).toEqual(['1990년', '3월', '15일']);
    expect([YEAR, MONTH, DAY].map((id) => wheelOf(id).props.accessibilityLabel as unknown)).toEqual(
      ['연도', '월', '일'],
    );
  });

  test.each([
    ['양력 윤년 2월', { year: 2024, month: 2 }, 29],
    ['양력 평년 2월', { year: 2023, month: 2 }, 28],
    ['음력 2월', { calendar: 'lunar', year: 2023, month: 2 }, 30],
  ] as const)('%s의 날수', async (_, value, days) => {
    await show(value);
    expect(wheelCount(DAY)).toBe(days);
  });

  test('달을 바꿔 없어진 날은 그달 끝으로 맞춥니다', async () => {
    await show({ year: 2023, month: 1, day: 31 });
    await scrollWheel(MONTH, 1);
    expect(onChange).toHaveBeenLastCalledWith(birth({ year: 2023, month: 2, day: 28 }));
    expect(wheelCount(DAY)).toBe(28);
  });

  test('확인 줄은 음력일 때만 보입니다', async () => {
    const solarConfirm = { text: '양력 1990년 5월 15일' };
    await show({}, { solarConfirm });
    expect(screen.queryByText(solarConfirm.text)).toBeNull();
    await screen.unmount();
    await show({ calendar: 'lunar' }, { solarConfirm });
    expect(screen.getByText(solarConfirm.text)).toBeTruthy();
  });

  test('확인 줄을 묻는 중에는 한 줄 skeleton입니다', async () => {
    await show({ calendar: 'lunar' }, { solarConfirm: { isLoading: true } });
    await advanceTime(300);
    expect(screen.getAllByTestId('skeleton-bone', { includeHiddenElements: true })).toHaveLength(1);
  });

  test('윤달은 그달 다음 칸이고, 읽을 때도 "윤"을 붙입니다', async () => {
    await show({ calendar: 'lunar', month: 4 }, { leapMonth: 4 });
    expect(wheelCount(MONTH)).toBe(13);
    expect(wheelValue(MONTH)).toBe('4월');
    await scrollWheel(MONTH, 4);
    expect(onChange).toHaveBeenLastCalledWith(
      birth({ calendar: 'lunar', month: 4, isLeapMonth: true }),
    );
    expect(wheelValue(MONTH)).toBe('윤4월');
    await scrollWheel(MONTH, 5);
    expect(onChange).toHaveBeenLastCalledWith(birth({ calendar: 'lunar', month: 5 }));
  });

  test('윤달을 모르면 열두 칸이고 받은 윤달 표시는 보지 않습니다', async () => {
    await show({ calendar: 'lunar', month: 4, isLeapMonth: true });
    expect(wheelCount(MONTH)).toBe(12);
    expect(wheelValue(MONTH)).toBe('4월');
  });

  test('양력에는 윤달 칸을 끼우지 않습니다', async () => {
    await show({ month: 4 }, { leapMonth: 4 });
    expect(wheelCount(MONTH)).toBe(12);
  });

  test('양력으로 바꾸면 윤달이 풀리고 날도 양력에 맞춥니다', async () => {
    await show({ calendar: 'lunar', year: 2023, month: 2, day: 30, isLeapMonth: true });
    await fireEvent.press(screen.getByRole('radio', { name: '양력' }));
    expect(onChange.mock.calls).toEqual([[birth({ year: 2023, month: 2, day: 28 })]]);
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  test('음력으로 바꾸면 날짜는 그대로입니다', async () => {
    await show();
    await fireEvent.press(screen.getByRole('radio', { name: '음력' }));
    expect(onChange.mock.calls).toEqual([[birth({ calendar: 'lunar' })]]);
    expect(vibrate).toHaveBeenCalledTimes(1);
  });
});

describe('일정 날짜', () => {
  function Host({ initial }: { initial: CalendarDate }) {
    const [value, setValue] = useState(initial);
    return (
      <DesignHarness>
        <SolarDatePicker
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
        />
      </DesignHarness>
    );
  }

  test('양력과 음력을 고르지 않고 휠만 있습니다', async () => {
    await render(<Host initial={calendarDate(1990, 3, 15)} />);
    expect(screen.queryByRole('radio')).toBeNull();
    expect([YEAR, MONTH, DAY].map(wheelCount)).toEqual([200, 12, 31]);
    await scrollWheel(DAY, 19);
    expect(onChange).toHaveBeenLastCalledWith('1990-03-20');
  });

  test('윤년 2월 29일에서 해를 바꾸면 28일이 됩니다', async () => {
    await render(<Host initial={calendarDate(2024, 2, 29)} />);
    await scrollWheel(YEAR, 125);
    expect(onChange).toHaveBeenLastCalledWith('2025-02-28');
    expect(wheelValue(DAY)).toBe('28일');
  });
});
