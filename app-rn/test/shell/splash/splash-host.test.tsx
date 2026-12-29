import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';
import { Text } from 'react-native';

import { covers } from '../../support/covers';
import { advanceTime, animatedStyle, DesignHarness, flatStyle } from '../../support/design-harness';

import type { MotionPrefs } from '@/design/interaction/motion-prefs';
import { patterns } from '@/design/interaction/patterns';
import { darkColors, lightColors } from '@/design/tokens/gen/tokens';
import { createSplashGate } from '@/shell/splash/splash-gate';
import { SplashHost } from '@/shell/splash/splash-host';
import { splashOpen } from '@/shell/splash/splash-open';

const NATIVE_REMOVAL = 200;
const hidden = { includeHiddenElements: true };

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(SplashScreen.hide).mockClear();
});
afterEach(() => {
  jest.useRealTimers();
});

async function open({
  prefs = {},
  scheme = 'light',
}: { prefs?: Partial<MotionPrefs>; scheme?: 'light' | 'dark' } = {}) {
  const onGone = jest.fn();
  const gate = createSplashGate(onGone);
  const tree = (isEntryReady: boolean) => (
    <DesignHarness prefs={prefs} scheme={scheme}>
      <SplashHost gate={gate} isEntryReady={isEntryReady}>
        <Text>다음 화면</Text>
      </SplashHost>
    </DesignHarness>
  );
  const { rerender } = await render(tree(false));
  return { gate, onGone, finishEntry: () => rerender(tree(true)) };
}

const cover = () => screen.queryByTestId('splash', hidden);
const book = () => screen.queryByTestId('splash-book', hidden);
const seepBlur = () => screen.queryByTestId('splash-seep-blur', hidden);

/** 층 그림을 다 읽습니다. 네이티브 스플래시가 걷히면 움직이기 시작합니다. */
async function loadImages() {
  const images = screen.getByTestId('splash', hidden).queryAll(({ type }) => type === 'Image');
  expect(images.length).toBeGreaterThan(0);
  for (const image of images) await fireEvent(image, 'loadEnd');
}

const bookScale = () => {
  const [first] = animatedStyle(screen.getByTestId('splash-book', hidden)).transform as [
    { scale: number },
  ];
  return first.scale;
};
const coverAngle = () => {
  const { transform } = animatedStyle(screen.getByTestId('splash-cover-back', hidden));
  return (transform as [unknown, { rotateY: string }])[1].rotateY;
};
/** 다 넘어간 뒷면은 돌리지 않습니다. */
const isOpened = () => coverAngle() === '0deg';

test.each([
  ['light', lightColors.bgBase],
  ['dark', darkColors.bgBase],
] as const)('%s: 바탕 위 화면 전체의 가운데에 닫힌 책이 놓입니다(V150)', async (scheme, color) => {
  covers({ decisions: ['D157'] });
  await open({ scheme });

  expect(flatStyle(screen.getByTestId('splash', hidden))).toMatchObject({
    position: 'absolute',
    backgroundColor: color,
  });
  expect(flatStyle(screen.getByTestId('splash-book', hidden))).toMatchObject({
    width: 288,
    height: 288,
  });
  expect(bookScale()).toBe(1);
});

test('층 그림을 다 읽기 전에는 네이티브 스플래시를 걷지 않습니다', async () => {
  await open();
  await advanceTime(500);
  expect(SplashScreen.hide).not.toHaveBeenCalled();

  await loadImages();
  expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
});

test('그림을 1초 안에 읽지 못하면 기다리지 않습니다', async () => {
  await open();
  await advanceTime(1000);
  expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
});

test('네이티브 스플래시가 걷힐 때까지 닫힌 책 그대로이고 그 뒤에 커집니다(#1699)', async () => {
  await open();
  await loadImages();
  await advanceTime(NATIVE_REMOVAL - 50);
  expect(bookScale()).toBe(1);

  await advanceTime(600);
  expect(bookScale()).toBeCloseTo(1.5);
});

test('진입 계산이 먼저 끝나도 책이 다 펼쳐진 뒤에 다음 화면이 스밉니다', async () => {
  const { finishEntry } = await open();
  await loadImages();
  await finishEntry();
  await advanceTime(NATIVE_REMOVAL + 1000);
  expect(seepBlur()).toBeNull();

  await advanceTime(350);
  expect(isOpened()).toBe(true);
  expect(seepBlur()).toBeTruthy();
  await advanceTime(patterns.appearSeep.duration + 50);
  expect(cover()).toBeNull();
  expect(seepBlur()).toBeNull();
  expect(screen.getByText('다음 화면')).toBeTruthy();
});

test('진입 계산이 늦으면 다 펼친 책으로 기다립니다', async () => {
  const { finishEntry } = await open();
  await loadImages();
  await advanceTime(5000);
  expect(book()).toBeTruthy();
  expect(isOpened()).toBe(true);

  await finishEntry();
  await advanceTime(500);
  expect(cover()).toBeNull();
});

test('동작 줄이기면 닫힌 책 그대로 있다가 다음 화면이 투명도만으로 나타납니다', async () => {
  const { finishEntry } = await open({ prefs: { reduceMotion: true } });
  await loadImages();
  await advanceTime(2000);
  expect(bookScale()).toBe(1);

  await finishEntry();
  await advanceTime(100);
  expect(cover()).toBeTruthy();
  expect(seepBlur()).toBeNull();
  await advanceTime(400);
  expect(cover()).toBeNull();
});

describe('광고 동의 창', () => {
  test('책을 다 펼치고 거둔 뒤, 바탕만 남으면 뜹니다', async () => {
    const { gate, finishEntry } = await open();
    await loadImages();
    await advanceTime(NATIVE_REMOVAL + 300);
    const showWindow = jest.fn();
    await act(async () => {
      void gate.clearForWindow().then(showWindow);
      await Promise.resolve();
    });

    await advanceTime(800);
    expect(showWindow).not.toHaveBeenCalled();
    expect(book()).toBeTruthy();

    await advanceTime(200 + patterns.disappearSeep.duration + 50);
    expect(showWindow).toHaveBeenCalledTimes(1);
    expect(book()).toBeNull();
    expect(cover()).toBeTruthy();

    await finishEntry();
    await advanceTime(500);
    expect(cover()).toBeNull();
  });

  test('덮개가 없거나 사라지면 기다리지 않습니다', async () => {
    const gate = createSplashGate();
    await gate.clearForWindow();
    expect(gate.store.getState().isClearRequested).toBe(false);

    gate.attach();
    const cleared = gate.clearForWindow();
    gate.detach();
    await cleared;
  });
});

test('덮개는 누름을 막지 않고 스크린리더가 읽지 않습니다', async () => {
  await open();
  expect(screen.queryByTestId('splash')).toBeNull();
  expect(cover()?.props.pointerEvents).toBe('none');
});

test('다 펼쳐지는 데 1.22초입니다', () => {
  expect(splashOpen.duration).toBe(1220);
});

test('덮개가 다 걷힌 뒤에 알립니다', async () => {
  const { onGone, finishEntry } = await open({ prefs: { reduceMotion: true } });
  await loadImages();
  await finishEntry();
  expect(cover()).not.toBeNull();
  expect(onGone).not.toHaveBeenCalled();
  await advanceTime(2000);
  expect(cover()).toBeNull();
  expect(onGone).toHaveBeenCalledTimes(1);
});
