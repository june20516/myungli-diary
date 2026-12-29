import { act, render, screen } from '@testing-library/react-native';
import { type ComponentRef, createRef, type ReactNode, useEffect } from 'react';
import { Keyboard, TextInput, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import {
  animatedStyle,
  advanceTime,
  DesignHarness,
  flatStyle,
  setFontScale,
} from '../../../support/design-harness';

import { FloatingButton } from '@/design/components/action/floating-button';
import { FeedbackHost } from '@/design/components/feedback/feedback-host';
import { useToast } from '@/design/components/feedback/toast';
import { ToastAnchor, ToastScope } from '@/design/components/feedback/toast-anchor';
import { BottomBarInsetContext } from '@/design/components/frame/bottom-bar-inset';
import { lightColors, radii } from '@/design/tokens/gen/tokens';

/** `setFontScale`이 정하는 시험 화면의 높이입니다. */
const SCREEN_HEIGHT = 844;

type Measure = (
  report: (x: number, y: number, width: number, height: number, left: number, top: number) => void,
) => void;

let showToast: ReturnType<typeof useToast>;
function Caller() {
  const toast = useToast();
  useEffect(() => {
    showToast = toast;
  }, [toast]);
  return null;
}

const host = (children: ReactNode, safeArea = 0) => (
  <SafeAreaInsetsContext value={{ top: 0, right: 0, bottom: safeArea, left: 0 }}>
    <DesignHarness>
      <FeedbackHost>{children}</FeedbackHost>
    </DesignHarness>
  </SafeAreaInsetsContext>
);

const call = (...args: Parameters<typeof showToast>) =>
  act(() => {
    showToast(...args);
  });

/** 화면 아래끝에서 토스트 아래끝까지의 거리. */
const bottomOf = (testID: string) => {
  let element = screen.getByTestId(testID).parent;
  while (element && element.props.pointerEvents !== 'none') element = element.parent;
  if (!element) throw new Error('토스트 자리가 없습니다');
  const { transform } = animatedStyle(element) as { transform: { translateY: number }[] };
  return -(transform[0]?.translateY ?? NaN);
};

/** 재는 모든 `View`가 화면의 이 높이에서 시작합니다. */
const placeAnchorAt = (top: number) =>
  jest
    .spyOn(View.prototype as unknown as { measure: Measure }, 'measure')
    .mockImplementation((report) => {
      report(0, 0, 350, 52, 20, top);
    });

beforeEach(() => {
  jest.useFakeTimers();
  setFontScale(1);
});
afterEach(() => {
  jest.useRealTimers();
});

test('반전색 알약이고 글자를 그대로 읽는 live region이며, 누름을 받지 않습니다', async () => {
  await render(host(<Caller />));
  await call('저장했어요', { icon: 'check', testID: 'x.toast' });
  const pill = screen.getByTestId('x.toast');
  expect(pill.props).toMatchObject({
    role: 'status',
    accessibilityLabel: '저장했어요',
    accessibilityLiveRegion: 'polite',
  });
  expect(flatStyle(pill)).toMatchObject({
    backgroundColor: lightColors.inverseBg,
    borderRadius: radii.full,
    maxWidth: 350,
  });
  expect(screen.getByText('저장했어요').props.numberOfLines).toBe(2);
  expect(bottomOf('x.toast')).toBe(16);
});

test('2.5초 뒤 사라지고, 부른 화면이 바로 닫혀도 끝까지 보입니다', async () => {
  await render(host(<Caller />));
  await call('저장했어요');
  await screen.rerender(host(null));
  await advanceTime(2400);
  expect(screen.getByText('저장했어요')).toBeOnTheScreen();
  await advanceTime(400);
  expect(screen.queryByText('저장했어요')).toBeNull();
});

test('새 토스트가 오면 이전 토스트는 바로 사라지고 하나만 남습니다', async () => {
  await render(host(<Caller />));
  await call('첫째');
  await advanceTime(500);
  await call('둘째');
  await advanceTime(400);
  expect(screen.queryByText('첫째')).toBeNull();
  expect(screen.getByText('둘째')).toBeOnTheScreen();
});

describe('위치(V51)', () => {
  const toast = { testID: 'toast' };

  test('안전 영역 위 16이고, 탭 바가 있으면 그 위 16입니다. 바뀐 높이는 다음 토스트부터 따릅니다', async () => {
    const withBar = (height: number) =>
      host(
        <BottomBarInsetContext value={height}>
          <Caller />
        </BottomBarInsetContext>,
        34,
      );
    await render(withBar(0));
    await call('안내', toast);
    expect(bottomOf('toast')).toBe(50);
    await advanceTime(3000);
    await screen.rerender(withBar(83));
    await call('안내', toast);
    expect(bottomOf('toast')).toBe(99);
  });

  test.each([
    ['올라와 있으면 키보드 위 16', true, 316],
    ['초점이 풀려 내려가는 중이면 안전 영역 위 16', false, 50],
  ])('키보드가 %s입니다', async (_name, isFocused, bottom) => {
    jest.spyOn(Keyboard, 'isVisible').mockReturnValue(true);
    jest
      .spyOn(Keyboard, 'metrics')
      .mockReturnValue({ screenX: 0, screenY: SCREEN_HEIGHT - 300, width: 390, height: 300 });
    const input = createRef<ComponentRef<typeof TextInput>>();
    await render(<TextInput ref={input} />);
    jest
      .spyOn(TextInput.State, 'currentlyFocusedInput')
      .mockReturnValue(isFocused ? (input.current ?? undefined) : undefined);
    await render(host(<Caller />, 34));
    await call('안내', toast);
    expect(bottomOf('toast')).toBe(bottom);
  });

  test('아래 고정 버튼이 있으면 탭 바보다 먼저 그 위 16이고, 버튼 화면이 닫혀도 자리가 남습니다', async () => {
    placeAnchorAt(700);
    const screens = (hasButton: boolean) =>
      host(
        <BottomBarInsetContext value={83}>
          {hasButton && (
            <ToastScope>
              <Caller />
              <FloatingButton>
                <View />
              </FloatingButton>
            </ToastScope>
          )}
        </BottomBarInsetContext>,
      );
    await render(screens(true));
    await call('안내', toast);
    expect(bottomOf('toast')).toBe(SCREEN_HEIGHT - 700 + 16);
    await screen.rerender(screens(false));
    await advanceTime(100);
    expect(bottomOf('toast')).toBe(SCREEN_HEIGHT - 700 + 16);
  });

  test('다른 화면의 버튼은 보지 않습니다', async () => {
    placeAnchorAt(700);
    await render(
      host(
        <>
          <ToastScope>
            <ToastAnchor>
              <View />
            </ToastAnchor>
          </ToastScope>
          <ToastScope>
            <Caller />
          </ToastScope>
        </>,
      ),
    );
    await call('안내', toast);
    expect(bottomOf('toast')).toBe(16);
  });
});
