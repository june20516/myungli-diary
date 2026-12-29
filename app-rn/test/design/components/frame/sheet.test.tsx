import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useEffect } from 'react';
import {
  AccessibilityInfo,
  BackHandler,
  type StyleProp,
  StyleSheet,
  Text,
  type ViewStyle,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  createGestureController,
  type GestureController,
} from 'react-native-gesture-handler/jest-utils';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
  setFontScale,
} from '../../../support/design-harness';
import { FakeCrashReporter } from '../../../support/fake-crash-reporter';

import { UnexpectedError } from '@/core/api/app-error';
import { ko } from '@/core/l10n/gen/ko';
import { errorMessage } from '@/core/l10n/problem-messages';
import { CrashReporterContext } from '@/core/platform/crash-reporter-context';
import {
  sheetFrame,
  sheetStackLift,
  shouldDismissSheet,
  type SheetSize,
} from '@/design/components/frame/sheet';
import { SheetHeading } from '@/design/components/frame/sheet-heading';
import { SheetHost, type Sheets, useSheets } from '@/design/components/frame/sheet-host';
import { SheetScrollView } from '@/design/components/frame/sheet-scroll-view';
import { sheetEnterFrame } from '@/design/interaction/frames';
import { type MotionPrefs } from '@/design/interaction/motion-prefs';
import { patterns, patternValues } from '@/design/interaction/patterns';
import { SurfaceActiveContext, useSurfaceActive } from '@/design/interaction/surface-active';
import { lightColors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const HEIGHT = 400;
const WINDOW_HEIGHT = 844;
const { sheetEnter, sheetExit } = patterns;

let sheets: Sheets;
function Screen() {
  const opened = useSheets();
  useEffect(() => {
    sheets = opened;
  }, [opened]);
  return <Text>{useSurfaceActive() ? '화면 켜짐' : '화면 멈춤'}</Text>;
}

type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
let backListeners: readonly BackListener[];
/** 나중에 등록한 것부터 묻습니다. 받은 곳이 없으면 false입니다. */
const pressBack = () =>
  backListeners.toReversed().some((listen) => listen({} as Parameters<BackListener>[0]) === true);
beforeEach(() => {
  jest.useFakeTimers();
  setFontScale(1);
  backListeners = [];
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, listener) => {
    backListeners = [...backListeners, listener];
    return {
      remove: () => {
        backListeners = backListeners.filter((other) => other !== listener);
      },
    };
  });
});
afterEach(() => {
  jest.useRealTimers();
});

const show = ({
  prefs = {},
  isOnTop = true,
}: {
  prefs?: Partial<MotionPrefs>;
  isOnTop?: boolean;
}) =>
  render(
    <GestureHandlerRootView>
      <DesignHarness prefs={prefs}>
        <SurfaceActiveContext value={isOnTop}>
          <SheetHost>
            <Screen />
          </SheetHost>
        </SurfaceActiveContext>
      </DesignHarness>
    </GestureHandlerRootView>,
  );

const sheetAt = (index: number) => {
  const sheet = screen.getAllByTestId('sheet', HIDDEN)[index];
  if (!sheet) throw new Error(`${String(index)}번 시트가 없습니다`);
  return sheet;
};
const sheetCount = () => screen.queryAllByTestId('sheet', HIDDEN).length;
const topOffset = (index = 0) => {
  const [{ translateY }] = animatedStyle(sheetAt(index)).transform as [{ translateY: number }];
  return translateY;
};
const veil = (index: number) => {
  const found = screen.getAllByTestId('sheet-veil', HIDDEN)[index];
  return found && animatedStyle(found).opacity;
};

/** 시트를 열고 높이까지 정합니다. 아직 움직이지는 않습니다. */
async function start(
  name: string,
  { size = 'half', height = HEIGHT }: { size?: SheetSize; height?: number } = {},
) {
  let result: Promise<string | undefined> = Promise.resolve(undefined);
  await act(() => {
    result = sheets.open<string>({
      size,
      label: name,
      screenId: `${name}-id`,
      content: (close) => (
        <SheetScrollView testID={`${name}-body`}>
          <Text
            onPress={() => {
              close('고른 값');
            }}
          >
            {name}
          </Text>
          <Surface name={name} />
        </SheetScrollView>
      ),
    });
  });
  await fireEvent(sheetAt(sheetCount() - 1), 'layout', { nativeEvent: { layout: { height } } });
  return { result };
}

function Surface({ name }: { name: string }) {
  return <Text>{`${name} ${useSurfaceActive() ? '켜짐' : '멈춤'}`}</Text>;
}

async function open(...args: Parameters<typeof start>) {
  const opened = await start(...args);
  await advanceTime(sheetEnter.duration);
  return opened;
}

/** 놓기 판정은 다음 박자에 닫기 시작하므로 조금 더 기다립니다. */
const closing = () => advanceTime(sheetExit.duration + 50);

/** 맨 위 시트를 `from`에서 잡아 끕니다. */
async function grab(from = 200): Promise<GestureController> {
  const pan = createGestureController('sheet-drag');
  await act(() => {
    pan.begin({ y: from });
    pan.activate({ y: from, translationY: 0 });
  });
  return pan;
}
const move = (pan: GestureController, translationY: number) =>
  act(() => {
    pan.update({ translationY });
  });
const release = (pan: GestureController, translationY: number, velocityY = 0) =>
  act(() => {
    pan.end({ translationY, velocityY });
  });
const scrollBody = (name: string, y: number) =>
  fireEvent.scroll(screen.getByTestId(`${name}-body`), {
    nativeEvent: { contentOffset: { x: 0, y } },
  });

/** RN의 시험 준비가 이미 넣어 둔 대역이라, 앞 시험의 기록을 지우고 씁니다. */
const spyOnAnnounce = () => jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockClear();

describe('크기', () => {
  test('half는 화면의 60%까지, full은 위 안전 영역과 12를 뺀 높이까지입니다', async () => {
    await show({});
    await open('half');
    expect(flatStyle(sheetAt(0)).maxHeight).toBeCloseTo(WINDOW_HEIGHT * 0.6);
    await fireEvent.press(screen.getByTestId('sheet-outside'));
    await closing();
    await open('full', { size: 'full' });
    expect(flatStyle(sheetAt(0)).maxHeight).toBe(WINDOW_HEIGHT - sheetFrame.fullTopGap);
  });

  test('쌓인 full은 아래 시트의 머리 14만큼 낮아집니다', async () => {
    await show({});
    await open('아래', { size: 'full' });
    await open('위', { size: 'full' });
    expect(flatStyle(sheetAt(1)).maxHeight).toBe(
      WINDOW_HEIGHT - sheetFrame.fullTopGap - patternValues.stack.peekHeight,
    );
  });
});

describe('열고 닫기', () => {
  test('자기 높이만큼 아래에서 420ms 동안 enter 곡선으로 올라옵니다', async () => {
    await show({});
    await start('시트');
    expect(animatedStyle(sheetAt(0)).opacity).toBe(0); // 높이를 알기 전
    await advanceTime(sheetEnter.duration / 2);
    // 움직임은 다음 프레임에 시작하므로 그만큼은 어긋날 수 있습니다.
    expect(Math.abs(topOffset() - sheetEnterFrame(0.5, 'full').shiftY * HEIGHT)).toBeLessThan(
      HEIGHT * 0.06,
    );
    await advanceTime(sheetEnter.duration / 2);
    expect(topOffset()).toBe(0);
    expect(animatedStyle(screen.getByTestId('sheet-scrim'))).toMatchObject({
      backgroundColor: lightColors.scrim,
      opacity: 1,
    });
  });

  test('고른 값을 돌려주고, 다 내려간 뒤에 사라집니다', async () => {
    await show({});
    const { result } = await open('시트');
    await fireEvent.press(screen.getByText('시트'));
    await expect(result).resolves.toBe('고른 값');
    expect(sheetCount()).toBe(1);
    await closing();
    expect(sheetCount()).toBe(0);
  });

  test('바깥을 누르면 맨 위 하나씩 닫히고 결과가 없습니다(V100)', async () => {
    await show({});
    const { result: lower } = await open('아래');
    const { result: upper } = await open('위');
    await fireEvent.press(screen.getByTestId('sheet-outside'));
    await closing();
    await expect(upper).resolves.toBeUndefined();
    expect(sheetCount()).toBe(1);
    await fireEvent.press(screen.getByTestId('sheet-outside'));
    await closing();
    await expect(lower).resolves.toBeUndefined();
    expect(sheetCount()).toBe(0);
  });

  test('뒤로 가기도 맨 위 하나만 닫고, 시트가 없으면 화면에 넘깁니다', async () => {
    await show({});
    expect(pressBack()).toBe(false);
    await open('아래');
    await open('위');
    await act(() => {
      expect(pressBack()).toBe(true);
    });
    await closing();
    expect(sheetCount()).toBe(1);
    await act(() => {
      expect(pressBack()).toBe(true);
    });
    await closing();
    expect(pressBack()).toBe(false);
  });

  test('두 시트를 잇달아 닫으면 둘 다 내려가며 사라집니다', async () => {
    await show({});
    await open('아래');
    await open('위');
    await act(() => {
      pressBack();
    });
    await act(() => {
      pressBack();
    });
    expect(sheetCount()).toBe(2);
    await closing();
    expect(sheetCount()).toBe(0);
  });

  test('위에 다른 화면이 덮여 있으면 뒤로 가기를 받지 않습니다', async () => {
    await show({ isOnTop: false });
    await open('시트');
    expect(pressBack()).toBe(false);
  });

  test('동작 줄이기: 제자리에서 투명도만 바뀝니다', async () => {
    await show({ prefs: { reduceMotion: true } });
    await start('시트');
    await advanceTime(100);
    expect(topOffset()).toBe(0);
    const { opacity } = animatedStyle(sheetAt(0));
    expect(opacity).toBeGreaterThan(0);
    expect(opacity).toBeLessThan(1);
  });
});

describe('끌어 닫기', () => {
  test('시트 높이의 25%에서 닫히고, 빠르게 튕기면 짧아도 닫힙니다', () => {
    expect(shouldDismissSheet({ distance: 135, velocity: 0, height: 540 })).toBe(true);
    expect(shouldDismissSheet({ distance: 134.9, velocity: 0, height: 540 })).toBe(false);
    expect(shouldDismissSheet({ distance: 0, velocity: 700, height: 540 })).toBe(false);
    expect(shouldDismissSheet({ distance: 0, velocity: 701, height: 540 })).toBe(true);
  });

  test('손가락을 따라 내려가고, 넘게 끌면 닫힙니다', async () => {
    await show({});
    await open('시트');
    const pan = await grab();
    await move(pan, 60);
    expect(topOffset()).toBe(60);
    await move(pan, 120);
    await release(pan, 120);
    await closing();
    expect(sheetCount()).toBe(0);
  });

  test('조금 끌었다 놓거나 끌기가 취소되면 제자리로 돌아옵니다', async () => {
    await show({});
    await open('시트');
    for (const end of ['end', 'cancel'] as const) {
      const pan = await grab();
      await move(pan, 90);
      expect(topOffset()).toBe(90);
      await act(() => {
        pan[end]({ translationY: 90, velocityY: 0 });
      });
      await advanceTime(500);
      expect(topOffset()).toBe(0);
    }
    expect(sheetCount()).toBe(1);
  });

  test('내용이 스크롤돼 있으면 스크롤만 하고, 맨 위를 넘은 몫만 끕니다', async () => {
    await show({});
    await open('시트');
    await scrollBody('시트', 60);
    const pan = await grab();
    await move(pan, 40);
    expect(topOffset()).toBe(0);
    await move(pan, 130);
    expect(topOffset()).toBe(30);
    await release(pan, 130);
    await advanceTime(500);
    // 내용은 맨 위까지 갔으므로, 다음 끌기는 처음부터 시트를 움직입니다.
    const next = await grab();
    await move(next, 40);
    expect(topOffset()).toBe(40);
  });

  test('핸들 자리는 내용이 스크롤돼 있어도 끌리고, 핸들 자리 밖은 아닙니다', async () => {
    await show({});
    await open('시트');
    await scrollBody('시트', 300);
    const { touchHeight } = sheetFrame.handleArea;
    const outside = await grab(touchHeight);
    await move(outside, 50);
    expect(topOffset()).toBe(0);
    await release(outside, 50);
    const handle = await grab(touchHeight - 1);
    await move(handle, 50);
    expect(topOffset()).toBe(50);
  });

  test('위로는 제자리보다 올라가지 않습니다', async () => {
    await show({});
    await open('시트');
    const pan = await grab();
    await move(pan, 50);
    await move(pan, -80);
    expect(topOffset()).toBe(0);
  });

  test('시트를 다시 올리는 동안의 스크롤은 스크롤한 거리로 치지 않습니다', async () => {
    await show({});
    await open('시트');
    const pan = await grab();
    await move(pan, 90);
    await move(pan, 40);
    // reanimated의 시험 환경은 스크롤 위치를 되돌리는 `scrollTo`를 할 수 없다고 알립니다.
    jest.spyOn(console, 'warn').mockReturnValue();
    await scrollBody('시트', 50);
    await move(pan, 60);
    expect(topOffset()).toBe(60);
  });
});

describe('쌓임(V110)', () => {
  test('올라갈 거리는 위 시트 높이 + 14 - 아래 시트 높이이고 음수면 0입니다', () => {
    expect(sheetStackLift({ below: 200, above: 540 })).toBe(354);
    expect(sheetStackLift({ below: 554, above: 540 })).toBe(0);
    expect(sheetStackLift({ below: 888, above: 540 })).toBe(0);
  });

  test('아래 시트는 머리 14가 보이게 올라가 조금 어두워지고, 위가 닫히면 돌아옵니다', async () => {
    await show({});
    await open('아래', { height: 200 });
    await start('위');
    await advanceTime(100);
    expect(topOffset(0)).toBeLessThan(0);
    expect(topOffset(0)).toBeGreaterThan(-214);
    await advanceTime(sheetEnter.duration);
    expect(topOffset(0)).toBeCloseTo(-214);
    expect(veil(0)).toBeCloseTo(0.08);
    expect(screen.getAllByTestId('sheet-scrim', HIDDEN)).toHaveLength(1);

    await fireEvent.press(screen.getByTestId('sheet-outside'));
    await closing();
    expect(topOffset(0)).toBeCloseTo(0);
    expect(veil(0)).toBe(0);
  });

  test('아래 시트가 이미 더 크면 움직이지 않고 어두워지기만 합니다', async () => {
    await show({});
    await open('아래', { size: 'full', height: 800 });
    await open('위');
    expect(topOffset(0)).toBeCloseTo(0);
    expect(veil(0)).toBeCloseTo(0.08);
  });

  test('위 시트를 끌어 내린 비율만큼 아래 시트가 내려오고 덮개도 걷힙니다', async () => {
    await show({});
    await open('아래', { height: 200 });
    await open('위');
    const pan = await grab();
    await move(pan, HEIGHT / 4);
    expect(topOffset(0)).toBeCloseTo(-214 * 0.75);
    expect(veil(0)).toBeCloseTo(0.08 * 0.75);
  });

  test('동작 줄이기: 아래 시트는 바로 올라간 자리이고 덮개 투명도만 바뀝니다', async () => {
    await show({ prefs: { reduceMotion: true } });
    await open('아래', { height: 200 });
    await start('위');
    await advanceTime(100);
    expect(topOffset(0)).toBe(-214);
    expect(veil(0)).toBeGreaterThan(0);
    expect(veil(0)).toBeLessThan(0.08);
  });
});

describe('닫히는 중에 여는 다음 시트', () => {
  const scrims = () =>
    screen.getAllByTestId('sheet-scrim', HIDDEN).map((scrim) => animatedStyle(scrim).opacity);

  test('화면에서 열면 쌓이지 않고 자기 덮개로 이어받습니다', async () => {
    await show({});
    await open('먼저', { size: 'full' });
    await fireEvent.press(screen.getByTestId('sheet-outside'));
    await advanceTime(100);
    await start('다음', { size: 'full' });
    expect(scrims()).toHaveLength(2);
    expect(flatStyle(sheetAt(1)).maxHeight).toBe(WINDOW_HEIGHT - sheetFrame.fullTopGap);
    await advanceTime(100);
    expect(veil(0)).toBe(0);
    await advanceTime(sheetEnter.duration);
    expect(sheetCount()).toBe(1);
    expect(scrims()).toEqual([1]);
  });

  test('시트에서 열면 아래 시트가 내려왔다 다시 올라가지 않습니다', async () => {
    await show({});
    await open('아래', { height: 200 });
    await open('먼저');
    await act(() => {
      pressBack();
    });
    await advanceTime(50);
    const lifted = topOffset(0);
    expect(lifted).toBeLessThan(-100);
    await start('다음');
    await advanceTime(20);
    expect(topOffset(0)).toBeLessThan(-100);
    await advanceTime(sheetEnter.duration);
    expect(topOffset(0)).toBeCloseTo(-214);
    expect(scrims()).toHaveLength(1);
  });
});

describe('접근성', () => {
  test('이름 있는 dialog이고 IA id로 찾을 수 있습니다', async () => {
    await show({});
    await open('시트');
    expect(screen.getByTestId('시트-id').props).toMatchObject({
      role: 'dialog',
      accessibilityLabel: '시트',
    });
    expect(screen.getAllByRole('button', { name: '닫기' })).toHaveLength(1);
  });

  test('덮인 화면과 시트는 위 시트가 다 사라질 때까지 숨습니다', async () => {
    await show({});
    await open('아래');
    expect(screen.queryByText(/^화면/)).toBeNull();
    await open('위');
    expect(screen.queryByText('아래')).toBeNull();
    expect(screen.getAllByRole('button', { name: '닫기' })).toHaveLength(1);
    await fireEvent.press(screen.getByTestId('sheet-outside'));
    expect(screen.queryByText('아래')).toBeNull();
    await closing();
    expect(screen.getByText('아래')).toBeOnTheScreen();
  });

  test('다 올라오면 첫 제목 하나만 초점을 받습니다', async () => {
    const focus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockReturnValue();
    const announce = spyOnAnnounce();
    await show({});
    await act(() => {
      void sheets.open({
        size: 'half',
        label: '시트',
        content: () => (
          <>
            <SheetHeading>
              <Text>첫 제목</Text>
            </SheetHeading>
            <SheetHeading>
              <Text>둘째 제목</Text>
            </SheetHeading>
          </>
        ),
      });
    });
    expect(focus).not.toHaveBeenCalled();
    await advanceTime(sheetEnter.duration);
    expect(focus).toHaveBeenCalledTimes(1);
    expect(announce).not.toHaveBeenCalled();
  });

  test('제목이 아직 없으면 시트 이름을 읽습니다', async () => {
    const announce = spyOnAnnounce();
    await show({});
    await open('시트');
    expect(announce).toHaveBeenCalledWith('시트');
  });
});

test('되풀이하는 움직임은 다 올라온 맨 위 시트에서만 켜집니다', async () => {
  await show({});
  expect(screen.getByText('화면 켜짐')).toBeOnTheScreen();
  await start('아래');
  expect(screen.getByText('화면 멈춤', HIDDEN)).toBeOnTheScreen();
  expect(screen.getByText('아래 멈춤')).toBeOnTheScreen();
  await advanceTime(sheetEnter.duration);
  expect(screen.getByText('아래 켜짐')).toBeOnTheScreen();
  await open('위');
  expect(screen.getByText('아래 멈춤', HIDDEN)).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('sheet-outside'));
  await closing();
  expect(screen.getByText('아래 켜짐')).toBeOnTheScreen();
});

test('스크롤 자리를 좌우로 넓혀도 내용의 배치는 그대로입니다', async () => {
  await show({});
  await act(() => {
    void sheets.open({
      size: 'full',
      label: '넓힘',
      content: () => (
        <SheetScrollView testID="wide" bleedX={24}>
          <Text>내용</Text>
        </SheetScrollView>
      ),
    });
  });
  const { style, contentContainerStyle } = screen.getByTestId('wide', HIDDEN).props as Record<
    string,
    StyleProp<ViewStyle>
  >;
  expect(StyleSheet.flatten(style)).toMatchObject({ marginHorizontal: -24 });
  expect(StyleSheet.flatten(contentContainerStyle)).toMatchObject({ paddingHorizontal: 24 });
});

describe('시트 안을 그리다 오류가 나면(AQ7-R3)', () => {
  let isBroken: boolean;
  let reporter: FakeCrashReporter;
  function Fragile() {
    if (isBroken) throw new TypeError('어긋난 값');
    return <Text>시트 내용</Text>;
  }
  const openFragile = async () => {
    await act(() => {
      void sheets.open({ size: 'half', label: '깨진 시트', content: () => <Fragile /> });
    });
    await fireEvent(sheetAt(sheetCount() - 1), 'layout', {
      nativeEvent: { layout: { height: HEIGHT } },
    });
    await advanceTime(sheetEnter.duration);
  };
  const retry = () => screen.queryByRole('button', { name: ko.actionRetry });

  beforeEach(async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    isBroken = true;
    reporter = new FakeCrashReporter();
    await render(
      <CrashReporterContext value={reporter}>
        <GestureHandlerRootView>
          <DesignHarness>
            <SheetHost>
              <Screen />
            </SheetHost>
          </DesignHarness>
        </GestureHandlerRootView>
      </CrashReporterContext>,
    );
  });

  test('시트에 오류 상태를 보이고 요약만 보고하며, 다시 시도하면 되살아납니다', async () => {
    await openFragile();
    expect(screen.getByText('화면 멈춤', HIDDEN)).toBeTruthy();
    expect(screen.getByText(errorMessage(ko, new UnexpectedError(null)))).toBeTruthy();
    expect(reporter.errors).toEqual([{ errorType: 'TypeError' }]);

    isBroken = false;
    await fireEvent.press(screen.getByRole('button', { name: ko.actionRetry }));
    expect(screen.getByText('시트 내용')).toBeTruthy();
  });

  test('끌어 내리기와 바깥 누르기로 닫고, 다시 열면 새로 그립니다', async () => {
    await openFragile();
    expect(retry()).toBeTruthy();
    const pan = await grab();
    await move(pan, HEIGHT / 2);
    await release(pan, HEIGHT / 2);
    await closing();
    expect(sheetCount()).toBe(0);

    await openFragile();
    expect(retry()).toBeTruthy();
    await fireEvent.press(screen.getByTestId('sheet-outside'));
    await closing();
    expect(sheetCount()).toBe(0);

    isBroken = false;
    await openFragile();
    expect(screen.getByText('시트 내용')).toBeTruthy();
    expect(retry()).toBeNull();
  });

  test('위에 쌓인 시트만 오류가 되고, 아래 시트는 그대로입니다', async () => {
    await open('아래');
    await openFragile();
    expect(sheetCount()).toBe(2);
    expect(retry()).toBeTruthy();

    await act(() => {
      pressBack();
    });
    await closing();
    expect(screen.getByText('아래 켜짐')).toBeTruthy();
  });
});
