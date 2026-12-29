import { act, render, screen } from '@testing-library/react-native';
import { AppState, type AppStateStatus, Text } from 'react-native';

import { type Clock, fixedClock, subscribeToMinutes, systemClock } from '@/core/clock/clock';
import { ClockProvider, useToday, useWallTime } from '@/core/clock/clock-context';

const appStateListeners = new Set<(state: AppStateStatus) => void>();
const resume = () => {
  for (const listener of appStateListeners) listener('active');
};
const onRender = jest.fn();
const onUnknownTimezone = jest.fn();

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  appStateListeners.clear();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    const onChange = listener as (state: AppStateStatus) => void;
    appStateListeners.add(onChange);
    return { remove: () => appStateListeners.delete(onChange) };
  });
});

afterEach(() => {
  jest.useRealTimers();
});

function Today() {
  const today = useToday();
  onRender(today);
  return <Text testID="today">{today}</Text>;
}

function WallClock() {
  const { hour, minute } = useWallTime();
  return <Text testID="clock">{`${String(hour)}:${String(minute)}`}</Text>;
}

const renderClock = (options: {
  clock?: Clock;
  profile?: string | null;
  device?: () => string | null;
}) =>
  render(
    <ClockProvider
      clock={options.clock ?? systemClock}
      profileTimezone={options.profile ?? null}
      deviceTimezone={options.device ?? (() => 'Asia/Seoul')}
      onUnknownTimezone={onUnknownTimezone}
    >
      <Today />
      <WallClock />
    </ClockProvider>,
  );

const textOf = (testID: string): unknown => screen.getByTestId(testID).props.children;
const elapse = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

test('자정에 날짜가 한 번만 바뀌고 시각은 분마다 바뀝니다', async () => {
  jest.setSystemTime(new Date('2026-10-13T14:59:30Z'));
  await renderClock({});
  expect([textOf('today'), textOf('clock')]).toEqual(['2026-10-13', '23:59']);

  await elapse(30_000);
  expect([textOf('today'), textOf('clock')]).toEqual(['2026-10-14', '0:0']);
  await elapse(60_000);
  expect(textOf('clock')).toBe('0:1');
  await elapse(600_000);
  expect(onRender.mock.calls).toEqual([['2026-10-13'], ['2026-10-14']]);
});

test('기기와 다른 프로필 시간대의 자정을 따릅니다', async () => {
  jest.setSystemTime(new Date('2026-10-14T06:59:00Z'));
  await renderClock({ profile: 'America/Los_Angeles' });
  expect(textOf('today')).toBe('2026-10-13');

  await elapse(60_000);
  expect(textOf('today')).toBe('2026-10-14');
});

test('앞으로 돌아오면 지난 시간과 바뀐 기기 시간대를 바로 따릅니다', async () => {
  let device = 'Asia/Seoul';
  jest.setSystemTime(new Date('2026-10-13T12:00:00Z'));
  await renderClock({ device: () => device });
  expect(textOf('clock')).toBe('21:0');

  device = 'America/New_York';
  jest.setSystemTime(new Date('2026-10-14T12:00:00Z'));
  await act(() => {
    resume();
  });

  expect([textOf('today'), textOf('clock')]).toEqual(['2026-10-14', '8:0']);
});

test('멈춘 시계의 시각', async () => {
  await renderClock({ clock: fixedClock(new Date('2026-10-13T03:07:40Z')) });

  expect([textOf('today'), textOf('clock')]).toEqual(['2026-10-13', '12:7']);
  expect(appStateListeners.size).toBe(0);
});

test('화면을 떠나면 더 듣지 않습니다', async () => {
  const { unmount } = await renderClock({});
  expect(appStateListeners.size).toBeGreaterThan(0);

  await unmount();

  expect(appStateListeners.size).toBe(0);
});

describe('subscribeToMinutes', () => {
  test('멈춘 시계는 타이머를 만들지 않습니다', () => {
    subscribeToMinutes(fixedClock(new Date()), jest.fn());

    expect(jest.getTimerCount()).toBe(0);
  });

  test('앞으로 돌아와도 타이머는 하나이고, 그만 들으면 없습니다', () => {
    const unsubscribe = subscribeToMinutes(systemClock, jest.fn());
    resume();
    expect(jest.getTimerCount()).toBe(1);

    unsubscribe();
    expect(jest.getTimerCount()).toBe(0);
  });
});

test('프로필의 시간대가 모르는 이름이면 기기 시간대로 보이고 한 번 알립니다', async () => {
  jest.setSystemTime(new Date('2026-10-13T03:00:00Z'));
  await renderClock({ profile: 'Mars/Olympus', device: () => 'Asia/Tokyo' });
  await elapse(120_000);

  expect(textOf('today')).toBe('2026-10-13');
  expect(onUnknownTimezone).toHaveBeenCalledTimes(1);
});
