import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';

import { advanceTime, animatedStyle, DesignHarness } from '../../../support/design-harness';

import { TabSwitchStack } from '@/design/components/frame/tab-switch-stack';
import { tabSwitchProgress } from '@/design/interaction/frames';
import type { MotionPrefs } from '@/design/interaction/motion-prefs';
import { useSurfaceActive } from '@/design/interaction/surface-active';

const keys = ['a', 'b', 'c'] as const;
type Key = (typeof keys)[number];

/** 눌린 횟수를 상태로 들고, 움직여도 되는지를 글로 보입니다. */
function Screen({ name }: { name: Key }) {
  const [count, setCount] = useState(0);
  const isActive = useSurfaceActive();
  return (
    <Pressable
      testID={`screen.${name}`}
      onPress={() => {
        setCount(count + 1);
      }}
    >
      <Text testID={`count.${name}`}>{String(count)}</Text>
      <Text testID={`active.${name}`}>{isActive ? '움직임' : '멈춤'}</Text>
    </Pressable>
  );
}

const screens = keys.map((key) => ({ key, content: <Screen name={key} /> }));
const stack = (selectedKey: Key, prefs: Partial<MotionPrefs> = {}) => (
  <DesignHarness prefs={prefs}>
    <TabSwitchStack selectedKey={selectedKey} screens={screens} />
  </DesignHarness>
);

const hidden = { includeHiddenElements: true };
const opacityOf = (key: Key) =>
  animatedStyle(screen.getByTestId(`tab-layer.${key}`, hidden)).opacity;
const textOf = (id: string) => screen.getByTestId(id, hidden).props.children as string;
const near = (value: number) => expect.closeTo(value, 1) as number;
const half = tabSwitchProgress(0.5);

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

test('처음에는 지금 탭만 그리고 움직이지 않습니다', async () => {
  await render(stack('a'));
  expect(opacityOf('a')).toBe(1);
  expect(screen.queryByTestId('tab-layer.b', hidden)).toBeNull();
});

test.each([{ reduceMotion: false }, { reduceMotion: true }])(
  '200ms 동안 투명도만 겹치며 바뀝니다($reduceMotion)',
  async (prefs) => {
    await render(stack('a', prefs));
    await screen.rerender(stack('b', prefs));
    await advanceTime(100);
    expect(opacityOf('a')).toEqual(near(1 - half));
    expect(opacityOf('b')).toEqual(near(half));
    await advanceTime(150);
    expect(opacityOf('a')).toBe(0);
    expect(opacityOf('b')).toBe(1);
  },
);

test('바뀌는 중에 다른 탭을 누르면 모두 지금 투명도에서 새로 시작합니다', async () => {
  await render(stack('a'));
  await screen.rerender(stack('b'));
  await advanceTime(100);
  const [a, b] = [Number(opacityOf('a')), Number(opacityOf('b'))];
  await screen.rerender(stack('c'));
  await advanceTime(100);
  expect(opacityOf('a')).toEqual(near(a * (1 - half)));
  expect(opacityOf('b')).toEqual(near(b * (1 - half)));
  expect(opacityOf('c')).toEqual(near(half));
  await advanceTime(150);
  expect([opacityOf('a'), opacityOf('b'), opacityOf('c')]).toEqual([0, 0, 1]);
});

test('바뀌는 중에 돌아가면 0으로 끊지 않고 이어 올라갑니다(A122)', async () => {
  await render(stack('a'));
  await screen.rerender(stack('b'));
  await advanceTime(100);
  const start = Number(opacityOf('a'));
  await screen.rerender(stack('a'));
  await advanceTime(100);
  expect(opacityOf('a')).toEqual(near(start + (1 - start) * half));
  await advanceTime(150);
  expect([opacityOf('a'), opacityOf('b')]).toEqual([1, 0]);
});

test('바뀌는 동안에도 새 화면만 누를 수 있고 읽힙니다', async () => {
  await render(stack('a'));
  await screen.rerender(stack('b'));
  await advanceTime(50);
  expect(screen.queryByTestId('screen.a')).toBeNull();
  await fireEvent.press(screen.getByTestId('screen.a', hidden));
  await fireEvent.press(screen.getByTestId('screen.b'));
  expect(textOf('count.a')).toBe('0');
  expect(textOf('count.b')).toBe('1');
});

test('사라지는 동안에는 앞 화면도 움직이고 다 사라지면 멈춥니다', async () => {
  await render(stack('a'));
  await screen.rerender(stack('b'));
  await advanceTime(100);
  expect(textOf('active.a')).toBe('움직임');
  expect(textOf('active.b')).toBe('움직임');
  await advanceTime(150);
  expect(textOf('active.a')).toBe('멈춤');
  expect(textOf('active.b')).toBe('움직임');
});

test('다른 탭에 다녀와도 화면의 상태가 그대로입니다', async () => {
  await render(stack('a'));
  await fireEvent.press(screen.getByTestId('screen.a'));
  await screen.rerender(stack('b'));
  await advanceTime(250);
  await screen.rerender(stack('a'));
  await advanceTime(250);
  expect(textOf('count.a')).toBe('1');
});
