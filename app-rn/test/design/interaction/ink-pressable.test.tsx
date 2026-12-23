import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { View } from 'react-native';

import { DesignHarness, flatStyle } from '../../support/design-harness';

import { InkPressable, type InkPressableProps } from '@/design/interaction/ink-pressable';
import type { MotionPrefs } from '@/design/interaction/motion-prefs';
import { patterns, patternValues } from '@/design/interaction/patterns';
import { AppText } from '@/design/text/app-text';

type Measure = (
  report: (x: number, y: number, width: number, height: number, left: number, top: number) => void,
) => void;

/** 화면의 (20, 100)에 놓인 80 x 60 요소입니다. */
const reportFrame: Measure = (report) => {
  report(0, 0, 80, 60, 20, 100);
};

beforeEach(() => {
  jest.useFakeTimers();
  jest
    .spyOn(View.prototype as unknown as { measure: Measure }, 'measure')
    .mockImplementation(reportFrame);
});

afterEach(() => {
  jest.useRealTimers();
});

const show = (props: InkPressableProps = {}, prefs: Partial<MotionPrefs> = {}) =>
  render(
    <DesignHarness prefs={prefs}>
      <InkPressable testID="target" {...props}>
        <AppText type="labelLg">누름</AppText>
      </InkPressable>
    </DesignHarness>,
  );

const pressAt = (pageX: number, pageY: number) =>
  fireEvent(screen.getByTestId('target'), 'pressIn', { nativeEvent: { pageX, pageY } });
const release = () => fireEvent(screen.getByTestId('target'), 'pressOut', { nativeEvent: {} });
const wait = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });

test('누른 자리에서 가장 먼 모서리까지 닿는 원으로 번집니다', async () => {
  await show({ inkColor: '#112233', borderRadius: 16 });
  expect(screen.queryByTestId('press-ink')).toBeNull();

  // 요소 안 (50, 40)이고 가장 먼 모서리는 (0, 0)입니다.
  await pressAt(70, 140);
  const radius = Math.hypot(50, 40);
  const ink = flatStyle(screen.getByTestId('press-ink'));
  expect(ink.width).toBeGreaterThanOrEqual(radius * 2);
  expect(Number(ink.left) + Number(ink.width) / 2).toBeCloseTo(50);
  expect(Number(ink.top) + Number(ink.height) / 2).toBeCloseTo(40);
  expect(ink).toHaveProperty('backgroundImage', expect.stringContaining('#11223300 100%'));
});

test('누르는 동안 남아 있고, 떼면 사라지는 시간이 지난 뒤 없어집니다', async () => {
  await show();
  await pressAt(60, 130);
  await wait(patterns.pressInk.duration * 5);
  expect(screen.getByTestId('press-ink')).toBeOnTheScreen();

  await release();
  await wait(patternValues.ink.release.duration + 100);
  expect(screen.queryByTestId('press-ink')).toBeNull();
});

test('동작 줄이기에서는 번지지 않고 요소 전체의 투명도만 바뀝니다', async () => {
  await show({ inkColor: '#112233' }, { reduceMotion: true });
  await pressAt(60, 130);
  const ink = flatStyle(screen.getByTestId('press-ink'));
  expect(ink).toMatchObject({ backgroundColor: '#112233', left: 0, right: 0 });
  expect(ink).not.toHaveProperty('backgroundImage');
});

test('버튼으로 읽고, 누름과 부르는 쪽의 pressIn, pressOut을 그대로 전합니다', async () => {
  const [onPress, onPressIn, onPressOut] = [jest.fn(), jest.fn(), jest.fn()];
  await show({ onPress, onPressIn, onPressOut });

  await pressAt(60, 130);
  await release();
  await fireEvent.press(screen.getByRole('button', { name: '누름' }));
  expect(onPressIn).toHaveBeenCalled();
  expect(onPressOut).toHaveBeenCalled();
  expect(onPress).toHaveBeenCalledTimes(1);
});

describe('누른 채 밀 때', () => {
  /** 실제 손가락처럼 responder로 보냅니다. RN이 부르는 콜백의 순서까지 봅니다. */
  const touch = (name: 'Grant' | 'Move' | 'Release', pageX: number, pageY: number) => {
    const target = screen.getByTestId('target');
    const nativeEvent = { pageX, pageY, touches: [], changedTouches: [] };
    const currentTarget = { measure: reportFrame };
    return fireEvent(target, `responder${name}`, {
      ...{ nativeEvent, currentTarget },
      persist: () => undefined,
    });
  };
  const dragTo = async (pageX: number, pageY: number) => {
    await touch('Grant', 40, 120);
    await wait(200);
    await touch('Move', pageX, pageY);
    await touch('Release', pageX, pageY);
  };

  test('18 넘게 움직이면 누르지 않은 것이고, 다음 누름은 그대로입니다', async () => {
    const onPress = jest.fn();
    await show({ onPress });
    await dragTo(59, 120);
    expect(onPress).not.toHaveBeenCalled();
    await dragTo(40, 120);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('18까지는 누름입니다', async () => {
    const onPress = jest.fn();
    await show({ onPress });
    await dragTo(40, 138);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('놓기 전에도 얼룩이 걷힙니다', async () => {
    await show({ onPress: jest.fn() });
    await touch('Grant', 40, 120);
    expect(screen.getByTestId('press-ink')).toBeTruthy();
    await touch('Move', 80, 120);
    await wait(patternValues.ink.release.duration + 50);
    expect(screen.queryByTestId('press-ink')).toBeNull();
  });

  test('밀다가 놓은 뒤 스크린리더로 누를 수 있습니다', async () => {
    const onPress = jest.fn();
    await show({ onPress });
    await dragTo(80, 120);
    await wait(0);
    await fireEvent.press(screen.getByTestId('target'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
