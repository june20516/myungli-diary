import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Dimensions, PixelRatio, ScrollView } from 'react-native';

import {
  advanceTime,
  DesignHarness,
  flatStyle,
  setFontScale,
} from '../../../support/design-harness';
import {
  adjustWheel,
  scrollWheel,
  wheelActions,
  wheelOf,
  wheelScrollOf,
  wheelValue,
} from '../../../support/wheel';

import { Wheel, WheelGroup, type WheelProps } from '@/design/components/input/wheel';
import { haptics } from '@/design/interaction/haptics';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const onChange = jest.fn();
let vibrate: jest.SpyInstance;
let scrollTo: jest.SpyInstance;

/** 고른 칸을 스스로 들고 있는 부모. `follows`가 거짓이면 휠이 알려도 값을 바꾸지 않습니다. */
function Host({
  index = 100,
  count = 200,
  follows = true,
  ...props
}: Partial<WheelProps> & { follows?: boolean }) {
  const [selected, setSelected] = useState(index);
  const [given, setGiven] = useState(index);
  if (given !== index) {
    setGiven(index);
    setSelected(index);
  }
  return (
    <DesignHarness>
      <WheelGroup>
        <Wheel
          testID="wheel"
          label="연도"
          count={count}
          index={selected}
          labelOf={(row) => `${String(row)}칸`}
          onChange={(next) => {
            onChange(next);
            if (follows) setSelected(next);
          }}
          {...props}
        />
      </WheelGroup>
    </DesignHarness>
  );
}

beforeEach(() => {
  jest.useFakeTimers();
  setFontScale(1);
  onChange.mockClear();
  vibrate = jest.spyOn(haptics, 'selection').mockImplementation(() => undefined);
  vibrate.mockClear();
  scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => undefined);
  scrollTo.mockClear();
});
afterEach(() => {
  jest.useRealTimers();
});

test('고른 칸에서 열리고 한 칸씩 멈춥니다', async () => {
  await render(<Host />);
  expect(wheelScrollOf('wheel').props).toMatchObject({
    contentOffset: { x: 0, y: 4000 },
    snapToInterval: 40,
  });
  expect(vibrate).not.toHaveBeenCalled();
});

test('한 칸 넘을 때마다 알리고 한 번 진동합니다', async () => {
  await render(<Host />);
  await scrollWheel('wheel', 100.4);
  expect(onChange).not.toHaveBeenCalled();
  await scrollWheel('wheel', 100.6);
  await scrollWheel('wheel', 101);
  await scrollWheel('wheel', 102);
  expect(onChange.mock.calls).toEqual([[101], [102]]);
  expect(vibrate).toHaveBeenCalledTimes(2);
});

test('도는 동안에는 부모가 다시 그려도 스크롤을 끊지 않습니다', async () => {
  await render(<Host />);
  for (const index of [101, 102, 104, 107]) await scrollWheel('wheel', index);
  await advanceTime(500);
  expect(scrollTo).not.toHaveBeenCalled();
  expect(wheelValue('wheel')).toBe('107칸');
});

test('부모가 값을 받지 않으면 멈춘 뒤 진동 없이 되돌립니다', async () => {
  await render(<Host follows={false} />);
  await scrollWheel('wheel', 101);
  vibrate.mockClear();
  expect(scrollTo).not.toHaveBeenCalled();
  await advanceTime(500);
  expect(scrollTo).toHaveBeenCalledWith({ y: 4000, animated: false });
  expect(vibrate).not.toHaveBeenCalled();
});

test('손을 대고 멈춰 있는 동안에는 되돌리지 않습니다', async () => {
  await render(<Host follows={false} />);
  await fireEvent(wheelScrollOf('wheel'), 'scrollBeginDrag');
  await scrollWheel('wheel', 101);
  await advanceTime(500);
  expect(scrollTo).not.toHaveBeenCalled();
  await fireEvent(wheelScrollOf('wheel'), 'scrollEndDrag');
  await advanceTime(500);
  expect(scrollTo).toHaveBeenCalledWith({ y: 4000, animated: false });
});

test('부모가 바꾼 값은 진동 없이 바로 보입니다', async () => {
  await render(<Host />);
  await screen.rerender(<Host index={20} />);
  expect(scrollTo).toHaveBeenCalledWith({ y: 800, animated: false });
  await scrollWheel('wheel', 20);
  expect(onChange).not.toHaveBeenCalled();
  expect(vibrate).not.toHaveBeenCalled();
});

test('칸이 줄어 없어진 칸이면 마지막 칸으로 갑니다', async () => {
  await render(<Host index={30} count={31} />);
  await screen.rerender(<Host index={30} count={28} />);
  expect(scrollTo).toHaveBeenCalledWith({ y: 27 * 40, animated: false });
  expect(wheelValue('wheel')).toBe('27칸');
});

test('보이는 칸 둘레만 그립니다', async () => {
  await render(<Host />);
  expect(screen.getByText('100칸', HIDDEN)).toBeTruthy();
  expect(screen.queryByText('50칸', HIDDEN)).toBeNull();
  await scrollWheel('wheel', 50);
  expect(screen.getByText('50칸', HIDDEN)).toBeTruthy();
  expect(screen.queryByText('100칸', HIDDEN)).toBeNull();
});

describe('스크린리더', () => {
  test('이름과 값을 가진 요소 하나이고, 칸은 읽지 않습니다', async () => {
    await render(<Host />);
    expect(wheelOf('wheel').props).toMatchObject({
      accessibilityRole: 'adjustable',
      accessibilityLabel: '연도',
      accessibilityValue: { text: '100칸' },
    });
    expect(screen.queryByText('100칸')).toBeNull();
  });

  test('올리고 내리면 한 칸 움직입니다', async () => {
    await render(<Host />);
    await adjustWheel('wheel', 'increment');
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 4040, animated: true });
    await adjustWheel('wheel', 'decrement');
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 3960, animated: true });
  });

  test('끝 칸에서는 더 갈 수 있는 쪽만 있습니다', async () => {
    await render(<Host index={0} count={2} />);
    expect(wheelActions('wheel')).toEqual(['increment']);
    await screen.rerender(<Host index={1} count={2} />);
    expect(wheelActions('wheel')).toEqual(['decrement']);
  });
});

test('쓸 수 없으면 끌 수도, 올리고 내릴 수도 없습니다', async () => {
  await render(<Host isEnabled={false} />);
  expect(wheelScrollOf('wheel').props.scrollEnabled).toBe(false);
  expect(wheelActions('wheel')).toEqual([]);
});

test('도는 중에 잠기면 알리지도 진동하지도 않고, 멈춘 뒤 고른 칸으로 되돌립니다', async () => {
  await render(<Host />);
  await scrollWheel('wheel', 101);
  await screen.rerender(<Host isEnabled={false} />);
  onChange.mockClear();
  vibrate.mockClear();
  await scrollWheel('wheel', 104);
  await advanceTime(500);
  expect(onChange).not.toHaveBeenCalled();
  expect(vibrate).not.toHaveBeenCalled();
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 4040, animated: false });
});

test('다섯 칸 높이이고 가운데 칸에 띠를 둡니다', async () => {
  await render(<Host />);
  expect(flatStyle(screen.getByTestId('wheel-group')).height).toBe(200);
  expect(flatStyle(screen.getByTestId('wheel-band'))).toMatchObject({
    top: 80,
    height: 40,
    backgroundColor: colors.statusBg,
  });
});

test('글자가 커지면 칸도 커지고 같은 칸이 가운데에 남습니다', async () => {
  await render(<Host />);
  const window = { width: 390, height: 844, scale: 3, fontScale: 2 };
  setFontScale(2);
  await act(() => {
    Dimensions.set({ window, screen: window });
  });
  const { height } = flatStyle(screen.getByTestId('wheel-band')) as { height: number };
  expect(height).toBeGreaterThan(40);
  expect(scrollTo).toHaveBeenCalledWith({ y: 100 * height, animated: false });
});

test('칸 높이는 큰 글자에서도 온전한 px라, 먼 칸에서도 어긋나지 않고 멈춥니다', async () => {
  jest.spyOn(PixelRatio, 'get').mockReturnValue(2.625);
  setFontScale(2);
  await render(<Host />);
  const pixels = (flatStyle(screen.getByTestId('wheel-band', HIDDEN)).height as number) * 2.625;
  expect(pixels).toBeGreaterThan(105);
  expect(pixels).toBeCloseTo(Math.round(pixels), 6);
  const { snapToInterval } = wheelScrollOf('wheel').props as { snapToInterval: number };
  expect(Math.trunc(snapToInterval * 2.625 + 1e-6)).toBe(Math.round(pixels));
});
