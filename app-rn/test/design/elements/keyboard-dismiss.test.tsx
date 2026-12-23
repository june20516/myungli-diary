import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useRef } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';
import {
  KeyboardAwareScrollView,
  KeyboardController,
  KeyboardEvents,
  useKeyboardState,
} from 'react-native-keyboard-controller';

import { DesignHarness, flatStyle } from '../../support/design-harness';
import { measureBoxes } from '../../support/measure-layout';

import {
  CARET_OFFSET,
  InputScrollView,
  useRevealInScroll,
} from '@/design/elements/input-scroll-view';
import { InputTapRegion, KeyboardDismissHost } from '@/design/elements/keyboard-dismiss';
import type { ViewHandle } from '@/design/interaction/ink-pressable';

const blur = jest.fn();
type Focused = ReturnType<typeof TextInput.State.currentlyFocusedInput>;

beforeEach(() => {
  blur.mockClear();
  jest
    .spyOn(TextInput.State, 'currentlyFocusedInput')
    .mockReturnValue({ blur } as unknown as Focused);
});

const setKeyboardVisible = (isVisible: boolean) => {
  type Select = NonNullable<Parameters<typeof useKeyboardState>[0]>;
  jest
    .mocked(useKeyboardState)
    .mockImplementation((select) => select?.({ isVisible } as Parameters<Select>[0]));
};

const show = () =>
  render(
    <DesignHarness>
      <KeyboardDismissHost>
        <InputTapRegion>
          <View testID="inside" />
        </InputTapRegion>
        <View testID="outside" />
      </KeyboardDismissHost>
    </DesignHarness>,
  );
const button = () => screen.queryByRole('button', { name: '키보드 내리기' });

test('키보드가 보이는 동안만 키보드 위 12, 오른쪽 20에 버튼을 띄웁니다', async () => {
  setKeyboardVisible(false);
  await show();
  expect(button()).toBeNull();
  await screen.unmount();

  setKeyboardVisible(true);
  await show();
  const shown = button();
  if (!shown) throw new Error('버튼이 없습니다');
  expect(flatStyle(shown)).toMatchObject({ width: 44, height: 44, borderRadius: 9999 });
  await fireEvent.press(shown);
  expect(blur).toHaveBeenCalledTimes(1);
});

test('키보드가 내려가기 시작하면 버튼을 바로 치웁니다', async () => {
  const listeners = new Map<string, () => void>();
  jest.mocked(KeyboardEvents.addListener).mockImplementation((name, listener) => {
    listeners.set(name, listener as () => void);
    return { remove: jest.fn() };
  });
  setKeyboardVisible(true);
  await show();
  await act(() => listeners.get('keyboardWillHide')?.());
  expect(button()).toBeNull();
  await act(() => listeners.get('keyboardWillShow')?.());
  expect(button()).not.toBeNull();
});

test('입력 칸 밖을 누르면 초점을 풀고, 안을 누르면 그대로 둡니다', async () => {
  setKeyboardVisible(true);
  await show();
  const host = screen.getByTestId('keyboard-dismiss-host');
  // 기기에서는 누름이 안쪽부터 차례로 알려집니다. 시험 도구는 가장 가까운 하나만 부릅니다.
  await fireEvent(screen.getByTestId('inside'), 'touchStart');
  await fireEvent(host, 'touchStart');
  expect(blur).not.toHaveBeenCalled();
  await fireEvent(screen.getByTestId('outside'), 'touchStart');
  expect(blur).toHaveBeenCalledTimes(1);
});

test('입력 스크롤 뷰는 커서를 버튼 자리 위에 두고 끌면 키보드를 내립니다', async () => {
  await render(
    <DesignHarness>
      <InputScrollView testID="scroll">
        <View />
      </InputScrollView>
    </DesignHarness>,
  );
  expect(CARET_OFFSET).toBe(20 + 44 + 12);
  expect(screen.getByTestId('scroll').props).toMatchObject({
    bottomOffset: CARET_OFFSET,
    keyboardDismissMode: 'on-drag',
    keyboardShouldPersistTaps: 'always',
  });
});

/** 스크롤 뷰의 `scrollTo`를 지켜봅니다. */
function watchScrollTo() {
  const scrollTo = jest.fn();
  Object.assign((KeyboardAwareScrollView as unknown as { prototype: object }).prototype, {
    scrollTo,
  });
  return scrollTo;
}

test('요소의 아래끝이 스크롤 뷰의 아래끝에 오게 스크롤합니다', async () => {
  const scrollTo = watchScrollTo();
  measureBoxes({ top: 500, height: 64 });
  function Revealing() {
    const target = useRef<ViewHandle>(null);
    const reveal = useRevealInScroll();
    return (
      <Pressable
        testID="reveal"
        onPress={() => {
          if (target.current) void reveal(target.current);
        }}
      >
        <View ref={target} />
      </Pressable>
    );
  }
  await render(
    <DesignHarness prefs={{ reduceMotion: true }}>
      <InputScrollView testID="scroll">
        <Revealing />
      </InputScrollView>
    </DesignHarness>,
  );
  await fireEvent(screen.getByTestId('scroll'), 'layout', {
    nativeEvent: { layout: { height: 400 } },
  });
  await fireEvent.press(screen.getByTestId('reveal'));
  expect(scrollTo).toHaveBeenCalledWith({ y: 164, animated: false });

  // 이미 그 자리면 다시 움직이지 않습니다.
  await fireEvent.scroll(screen.getByTestId('scroll'), {
    nativeEvent: { contentOffset: { y: 164 } },
  });
  await fireEvent.press(screen.getByTestId('reveal'));
  expect(scrollTo).toHaveBeenCalledTimes(1);
});

test.each([
  { os: 'android', scrolled: [{ y: 500 + 24 + CARET_OFFSET - (700 - 300), animated: false }] },
  { os: 'ios', scrolled: [] },
] as const)('$os: 키보드가 뜨면 빈 칸의 첫 줄을 키보드 위로 올립니다', async ({ os, scrolled }) => {
  jest.replaceProperty(Platform, 'OS', os);
  const scrollTo = watchScrollTo();
  const listeners = new Map<string, () => void>();
  jest.mocked(KeyboardEvents.addListener).mockImplementation((name, listener) => {
    listeners.set(name, listener as () => void);
    return { remove: jest.fn() };
  });
  type KeyboardState = ReturnType<typeof KeyboardController.state>;
  jest.mocked(KeyboardController.state).mockReturnValue({ height: 334 } as KeyboardState);
  const measureLayout = (_: unknown, report: (...box: number[]) => void) => {
    report(0, 500, 300, 24);
  };
  jest
    .spyOn(TextInput.State, 'currentlyFocusedInput')
    .mockReturnValue({ blur, measureLayout } as unknown as Focused);
  await render(
    <DesignHarness prefs={{ reduceMotion: true }}>
      <InputScrollView testID="scroll" keyboardOverlapOffset={34}>
        <View />
      </InputScrollView>
    </DesignHarness>,
  );
  await fireEvent(screen.getByTestId('scroll'), 'layout', {
    nativeEvent: { layout: { height: 700 } },
  });
  await act(async () => {
    listeners.get('keyboardDidShow')?.();
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
  expect(scrollTo.mock.calls.flat()).toEqual(scrolled);
});
