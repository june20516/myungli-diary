import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { GestureHandlerRootView, State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
  setFontScale,
} from '../../../support/design-harness';

import {
  calendarDate,
  type CalendarDate,
  type CalendarMonth,
  monthOf,
} from '@/core/clock/calendar-date';
import { CalendarLegend } from '@/design/components/calendar/calendar-legend';
import {
  calendarMonth,
  CalendarMonthView,
  type CalendarMonthViewProps,
  swipeDirection,
} from '@/design/components/calendar/calendar-month';
import type { SheetPress } from '@/design/elements/open-ring';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const TODAY = calendarDate(2026, 10, 16);
const month = (text: string) => text as CalendarMonth;

const log = jest.fn();
beforeEach(() => {
  log.mockClear();
  setFontScale(1);
});

type Options = Partial<CalendarMonthViewProps>;

/** 고른 날짜와 넘긴 달을 스스로 들고, 받은 값을 `log`에 남깁니다. */
function Calendar({ month: initial = monthOf(TODAY), ...props }: Options) {
  const [shown, setShown] = useState(initial);
  const [selected, setSelected] = useState<CalendarDate>();
  return (
    <GestureHandlerRootView>
      <DesignHarness>
        <CalendarMonthView
          month={shown}
          cellOf={(date) => ({ date, label: `칸 ${date}` })}
          today={TODAY}
          selected={selected}
          skeletonDelay={0}
          onSelect={(date) => {
            log(date);
            setSelected(date);
          }}
          onMonthChange={(next) => {
            log(next);
            setShown(next);
          }}
          {...props}
        />
      </DesignHarness>
    </GestureHandlerRootView>
  );
}
const show = (options?: Options) => render(<Calendar {...options} />);
const dayOf = (date: string) => screen.getByLabelText(`칸 ${date}`);

const swipe = (translationX: number, velocityX = 0) =>
  act(() => {
    fireGestureHandler(getByGestureTestId('month-swipe'), [
      { state: State.BEGAN, translationX: 0 },
      { state: State.ACTIVE, translationX: 0 },
      { state: State.ACTIVE, translationX, velocityX },
      { state: State.END, translationX, velocityX },
    ]);
  });

test('일요일에 시작하는 42칸이고, 오늘 칸에만 윤곽을 둡니다', async () => {
  await show();
  const days = screen.getAllByTestId(/^day-\d/);
  expect(days).toHaveLength(42);
  expect(days[0]?.props.testID).toBe('day-2026-09-27');
  expect(days[41]?.props.testID).toBe('day-2026-11-07');
  expect(screen.getAllByTestId('seal-outline')).toHaveLength(1);
  expect(within(screen.getByTestId(`day-${TODAY}`)).getByTestId('seal-outline')).toBeOnTheScreen();
});

test('요일 색은 요일 머리에만 씁니다', async () => {
  await show();
  const weekdays = within(screen.getByTestId('month-weekdays'));
  const colorOf = (name: string) => flatStyle(weekdays.getByText(name));
  expect(colorOf('일')).toMatchObject({ color: colors.calendarWeekdaySun });
  expect(colorOf('토')).toMatchObject({ color: colors.calendarWeekdaySat });
  for (const name of ['월', '화', '수', '목', '금']) {
    expect(colorOf(name)).toMatchObject({ color: colors.textSecondary });
  }
  for (const [date, day] of [
    ['2026-10-04', '4'],
    ['2026-10-10', '10'],
  ] as const) {
    expect(flatStyle(within(dayOf(date)).getByText(day))).toMatchObject({
      color: colors.textPrimary,
    });
  }
});

test('날짜를 누르면 알리고 고른 칸으로 보입니다', async () => {
  await show();
  await fireEvent.press(dayOf('2026-10-21'));
  expect(log).toHaveBeenCalledWith('2026-10-21');
  expect(dayOf('2026-10-21')).toBeSelected();
});

test('이전과 다음을 누르면 달을 넘기고 격자만 스밉니다', async () => {
  jest.useFakeTimers();
  await show();
  const next = screen.getByRole('button', { name: '다음 달' });
  expect(flatStyle(next)).toMatchObject({
    width: calendarMonth.headerTarget,
    height: calendarMonth.headerTarget,
  });
  await fireEvent.press(next);
  await advanceTime(100);
  expect(screen.getByText('2026년 11월')).toBeOnTheScreen();
  expect(animatedStyle(screen.getByTestId('month-grid')).opacity).toBeLessThan(1);
  await advanceTime(600);
  await fireEvent.press(screen.getByRole('button', { name: '이전 달' }));
  expect(log.mock.calls).toEqual([[month('2026-11')], [month('2026-10')]]);
  await advanceTime(600);
  jest.useRealTimers();
});

test('왼쪽으로 밀면 다음 달, 오른쪽으로 밀면 이전 달입니다', async () => {
  await show();
  await swipe(-120);
  expect(log).toHaveBeenLastCalledWith(month('2026-11'));
  await swipe(120);
  expect(log).toHaveBeenLastCalledWith(month('2026-10'));
  await swipe(-20);
  expect(log).toHaveBeenCalledTimes(2);
});

test('빠르게 던지면 끈 거리보다 던진 쪽을 따릅니다', () => {
  expect(swipeDirection(-60, 625)).toBe(1);
  expect(swipeDirection(-60, 100)).toBe(-1);
  expect(swipeDirection(-20, 100)).toBe(0);
});

test.each([
  ['이전 달', '1900-02', 200, undefined],
  ['다음 달', '2099-12', -200, undefined],
  ['다음 달', '2026-10', -200, month('2026-10')],
])('%s: %s이 끝이면 누르거나 밀어도 넘기지 않습니다', async (name, first, distance, lastMonth) => {
  await show({ month: month(first), lastMonth });
  const step = screen.getByRole('button', { name });
  expect(step).toBeDisabled();
  await fireEvent.press(step);
  await swipe(distance, distance * 4);
  expect(log).not.toHaveBeenCalled();
});

test('지원 범위 밖 날짜와 막은 날짜는 누를 수 없습니다', async () => {
  await show({ month: month('1900-02') });
  expect(dayOf('1900-01-30')).toBeDisabled();
  expect(dayOf('1900-01-31')).toBeEnabled();
  await screen.unmount();
  await show({ month: month('2099-12') });
  expect(dayOf('2100-01-01')).toBeDisabled();
  await screen.unmount();
  await show({ isDateEnabled: (date) => date <= TODAY });
  expect(dayOf(TODAY)).toBeEnabled();
  expect(dayOf('2026-10-17')).toBeDisabled();
});

test('불러오는 중에는 이 달 칸의 바탕과 도장 자리만 뼈이고 숫자는 바로 보입니다', async () => {
  await show({ isLoading: true });
  expect(screen.getAllByTestId('day-bones', HIDDEN)).toHaveLength(31);
  expect(screen.getAllByTestId('seal-bone', HIDDEN)).toHaveLength(31);
  expect(
    within(screen.getByTestId('day-2026-09-27')).queryByTestId('day-bones', HIDDEN),
  ).toBeNull();
  expect(within(dayOf('2026-10-05')).getByText('5')).toBeOnTheScreen();
  expect(screen.getAllByLabelText('불러오는 중')).toHaveLength(1);

  await screen.rerender(<Calendar />);
  expect(screen.queryByTestId('day-bones', HIDDEN)).toBeNull();
  expect(screen.queryByLabelText('불러오는 중')).toBeNull();
});

test('달을 바꿀 때만 새 제목을 한 번 알립니다', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  announce.mockClear();
  await show({ isLoading: true });
  await screen.rerender(<Calendar />);
  expect(announce).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: '다음 달' }));
  expect(announce.mock.calls).toEqual([['2026년 11월']]);
});

test('달력 탭을 다시 누르면 스크린리더 초점이 오늘 칸으로 갑니다(V127)', async () => {
  const send = jest
    .spyOn(AccessibilityInfo, 'sendAccessibilityEvent')
    .mockImplementation(jest.fn());
  send.mockClear();
  await show();
  expect(send).not.toHaveBeenCalled();
  await screen.rerender(<Calendar todayFocusRequest={1} />);
  expect(send.mock.calls).toEqual([[expect.anything(), 'focus']]);
  const [[target]] = send.mock.calls as unknown as [[{ props: { accessibilityLabel: string } }]];
  expect(target.props.accessibilityLabel).toBe(`칸 ${TODAY}`);
});

describe('범례와 규칙 입구', () => {
  const showLegend = (onRulePress: SheetPress) =>
    render(
      <DesignHarness>
        <CalendarLegend onRulePress={onRulePress} />
      </DesignHarness>,
    );

  test('무난한 날 없이 세 단계를 차례로 둡니다', async () => {
    await showLegend(jest.fn());
    const swatches = screen.getAllByTestId(/^legend-/);
    expect(swatches.map((swatch) => flatStyle(swatch).backgroundColor)).toEqual([
      colors.calendarLevelGreat,
      colors.calendarLevelGood,
      colors.calendarLevelCaution,
    ]);
    const legend = within(screen.getByTestId('calendar.legend.body'));
    expect(legend.getAllByText(/날$/).map(({ children }) => children[0])).toEqual([
      '아주 잘 풀리는 날',
      '잘 풀리는 날',
      '조심할 날',
    ]);
  });

  test('규칙 입구는 44까지 눌리고, 연 시트가 닫힐 때까지 테두리를 두릅니다(V129)', async () => {
    let close = () => undefined as unknown;
    await showLegend(() => new Promise<void>((resolve) => (close = resolve)));
    const entry = screen.getByRole('button', { name: '길흉은 어떻게 정해지나요' });
    const { hitSlop } = entry.props as { hitSlop: { top: number; bottom: number } };
    expect(hitSlop.top).toBeGreaterThan(0);
    expect(hitSlop.top + hitSlop.bottom).toBeLessThan(44);
    expect(screen.queryByTestId('rule-open-ring')).toBeNull();
    await fireEvent.press(entry);
    expect(flatStyle(screen.getByTestId('rule-open-ring'))).toMatchObject({
      borderWidth: 1.5,
      borderColor: colors.actionPrimary,
    });
    await act(async () => {
      close();
      await Promise.resolve();
    });
    expect(screen.queryByTestId('rule-open-ring')).toBeNull();
  });
});
