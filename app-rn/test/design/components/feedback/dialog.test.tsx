import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, BackHandler, TextInput, View } from 'react-native';

import { advanceTime, DesignHarness, flatStyle } from '../../../support/design-harness';

import type { NoticeContent, QuestionContent } from '@/design/components/feedback/dialog';
import { type Dialogs, FeedbackHost, useDialogs } from '@/design/components/feedback/feedback-host';
import { haptics } from '@/design/interaction/haptics';
import type { ColorScheme } from '@/design/theme/theme';
import { darkColors, lightColors, radii, space } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const question: QuestionContent = {
  variant: 'confirm',
  title: '저장할까요?',
  body: '쓴 내용을 저장해요.',
  confirm: '저장',
  cancel: '취소',
  testID: 'x.confirm',
};
const destructive: QuestionContent = {
  ...question,
  variant: 'destructive',
  title: '일기를 지울까요?',
  confirm: '지우기',
};

let dialogs: Dialogs;
/** 확인 창을 여는 화면. 받은 API를 시험이 직접 부릅니다. */
function Screen({ onReady }: { onReady: (api: Dialogs) => void }) {
  onReady(useDialogs());
  return <View testID="screen" />;
}

let pressBack: () => boolean | undefined;

beforeEach(() => {
  jest.useFakeTimers();
  // RN의 시험 준비가 이미 대역으로 바꿔 두어, 앞 시험의 기록만 지웁니다.
  jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockClear();
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, handler) => {
    pressBack = () => handler({ type: 'hardwareBackPress', timeStamp: 0 });
    return { remove: jest.fn() };
  });
});
afterEach(() => {
  jest.useRealTimers();
});

const showHost = (scheme: ColorScheme = 'light') =>
  render(
    <DesignHarness scheme={scheme}>
      <FeedbackHost>
        <Screen
          onReady={(api) => {
            dialogs = api;
          }}
        />
      </FeedbackHost>
    </DesignHarness>,
  );

async function ask(content: QuestionContent, scheme?: ColorScheme) {
  await showHost(scheme);
  const answer = jest.fn();
  await act(async () => {
    void dialogs.ask(content).then(answer);
    await Promise.resolve();
  });
  await advanceTime(400);
  return answer;
}

async function notify(content: Omit<NoticeContent, 'variant'>) {
  await showHost();
  const closed = jest.fn();
  await act(async () => {
    void dialogs.notify(content).then(closed);
    await Promise.resolve();
  });
  await advanceTime(400);
  return closed;
}

const button = (name: string) => screen.getByRole('button', { name });
const press = async (element: ReturnType<typeof button>) => {
  await fireEvent.press(element);
  await advanceTime(300);
};
const back = async () => {
  await act(() => {
    expect(pressBack()).toBe(true);
  });
  await advanceTime(300);
};
const pressScrim = () => press(screen.getByTestId('dialog-scrim', HIDDEN));

describe('고르는 확인 창', () => {
  test('제목이 창의 이름이고, 답하면 사라집니다', async () => {
    const answer = await ask(question);
    const panel = screen.getByTestId('x.confirm');
    expect(panel.props).toMatchObject({ role: 'alertdialog', accessibilityLabel: '저장할까요?' });
    expect(screen.getByRole('header', { name: '저장할까요?' })).toBeOnTheScreen();
    expect(screen.getByText('쓴 내용을 저장해요.')).toBeOnTheScreen();
    await press(button('저장'));
    expect(answer).toHaveBeenCalledWith(true);
    expect(screen.queryByTestId('x.confirm')).toBeNull();
  });

  test('취소는 false입니다', async () => {
    const answer = await ask(question);
    await press(button('취소'));
    expect(answer).toHaveBeenCalledWith(false);
  });

  test.each([question, destructive])('$variant: 뒤로 가기는 취소와 같습니다', async (content) => {
    const answer = await ask(content);
    await back();
    expect(answer).toHaveBeenCalledWith(false);
  });

  test('바깥을 누르면 confirm은 취소이고 destructive는 닫히지 않습니다', async () => {
    const answer = await ask(question);
    await pressScrim();
    expect(answer).toHaveBeenCalledWith(false);
    await screen.unmount();

    const kept = await ask(destructive);
    await pressScrim();
    expect(kept).not.toHaveBeenCalled();
    expect(screen.getByText('일기를 지울까요?')).toBeOnTheScreen();
  });

  test('경고 표시는 destructive의 제목 앞에만 있습니다', async () => {
    await ask(destructive);
    expect(screen.getAllByTestId(/^icon-warningCircle/, HIDDEN)).toHaveLength(1);
    expect(screen.getByTestId('dialog-confirm')).not.toContainElement(
      screen.getByTestId(/^icon-warningCircle/, HIDDEN),
    );
    await screen.unmount();
    await ask(question);
    expect(screen.queryByTestId(/^icon-warningCircle/, HIDDEN)).toBeNull();
  });

  test('medium 진동은 destructive 확정에서만 울립니다', async () => {
    const medium = jest.spyOn(haptics, 'medium').mockImplementation(() => undefined);
    await ask(question);
    await press(button('저장'));
    await screen.unmount();
    await ask(destructive);
    await press(button('취소'));
    expect(medium).not.toHaveBeenCalled();
    await screen.unmount();
    await ask(destructive);
    await press(button('지우기'));
    expect(medium).toHaveBeenCalledTimes(1);
  });

  test.each(['light', 'dark'] as const)(
    '%s: 취소는 fill.soft 바탕, 높이 44입니다',
    async (scheme) => {
      await ask(question, scheme);
      expect(flatStyle(screen.getByTestId('dialog-cancel'))).toMatchObject({
        backgroundColor: (scheme === 'light' ? lightColors : darkColors).fillSoft,
        borderRadius: radii.md,
        minHeight: 44,
        paddingHorizontal: space.s12,
      });
    },
  );

  describe('버튼 배치(V65)', () => {
    const layout = async (row: number, label: number) => {
      const event = (width: number) => ({ nativeEvent: { layout: { width } } });
      await fireEvent(screen.getByTestId('dialog-actions'), 'layout', event(row));
      await fireEvent(screen.getByTestId('dialog-label-ruler', HIDDEN), 'layout', event(label));
    };
    const order = () =>
      screen.getAllByTestId(/^dialog-(confirm|cancel)$/).map(({ props }) => String(props.testID));

    test('반쪽에 들어가면 나란히, 취소가 먼저입니다', async () => {
      await ask(question);
      await layout(294, 119);
      expect(flatStyle(screen.getByTestId('dialog-actions'))).toEqual({
        flexDirection: 'row',
        gap: space.s8,
      });
      expect(order()).toEqual(['dialog-cancel', 'dialog-confirm']);
    });

    test('한 글자라도 넘치면 세로로 쌓고 확정이 위입니다', async () => {
      await ask(question);
      await layout(294, 120);
      expect(flatStyle(screen.getByTestId('dialog-actions')).flexDirection).toBeUndefined();
      expect(order()).toEqual(['dialog-confirm', 'dialog-cancel']);
    });
  });

  test('열린 동안 뒤 화면은 읽히지 않고, 스크린리더는 버튼이 아니라 제목에서 시작합니다', async () => {
    const focused = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent');
    await ask(question);
    expect(screen.getByTestId('screen', HIDDEN).parent?.props.importantForAccessibility).toBe(
      'no-hide-descendants',
    );
    expect(focused).toHaveBeenCalledTimes(1);
    expect(focused).toHaveBeenCalledWith(
      expect.objectContaining({
        props: expect.objectContaining({ accessibilityRole: 'header' }) as object,
      }),
      'focus',
    );
    await press(button('취소'));
    expect(screen.getByTestId('screen').parent?.props.importantForAccessibility).toBe('auto');
  });
});

describe('안내(notice)', () => {
  const notice = {
    title: '이미 연결된 계정이에요',
    body: '다른 계정에 쓰고 있어요.',
    confirm: '확인',
  };

  test('확인 버튼 하나뿐이고 누르면 진동 없이 닫힙니다', async () => {
    const medium = jest.spyOn(haptics, 'medium').mockImplementation(() => undefined);
    const closed = await notify(notice);
    expect(screen.getAllByRole('button').map((item) => String(item.props.testID))).toEqual(
      expect.arrayContaining(['dialog-confirm']),
    );
    expect(screen.queryByTestId('dialog-cancel')).toBeNull();
    await press(button('확인'));
    expect(closed).toHaveBeenCalledTimes(1);
    expect(medium).not.toHaveBeenCalled();
  });

  test('바깥 누르기와 뒤로 가기도 확인과 같습니다', async () => {
    const byScrim = await notify(notice);
    await pressScrim();
    expect(byScrim).toHaveBeenCalledTimes(1);
    await screen.unmount();
    const byBack = await notify(notice);
    await back();
    expect(byBack).toHaveBeenCalledTimes(1);
  });

  test('스크린리더는 확인 버튼에서 시작하고 본문을 이어 알립니다', async () => {
    const focused = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent');
    const announced = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');
    await notify(notice);
    expect(focused).toHaveBeenCalledWith(
      expect.objectContaining({
        props: expect.objectContaining({ testID: 'dialog-confirm' }) as object,
      }),
      'focus',
    );
    expect(announced).toHaveBeenCalledWith(notice.body, { queue: true });
  });

  test('제목이 없으면 본문이 창의 이름입니다', async () => {
    await notify({ body: notice.body, confirm: '확인', testID: 'x.notice' });
    expect(screen.getByTestId('x.notice').props.accessibilityLabel).toBe(notice.body);
    expect(screen.queryByRole('header')).toBeNull();
  });
});

test('열리면 입력 칸의 초점을 가져가 키보드를 내리고, 닫히면 돌려줍니다', async () => {
  const input = { blur: jest.fn(), focus: jest.fn() };
  const focused = jest
    .spyOn(TextInput.State, 'currentlyFocusedInput')
    .mockReturnValue(input as unknown as ReturnType<typeof TextInput.State.currentlyFocusedInput>);
  await ask(question);
  expect(input.blur).toHaveBeenCalledTimes(1);
  expect(input.focus).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByRole('button', { name: '취소' }));
  expect(input.focus).toHaveBeenCalledTimes(1);
  focused.mockRestore();
});

test('연 화면이 사라져 모두 취소하면 답은 false이고, 사라질 입력 칸에 초점을 돌려주지 않습니다', async () => {
  const input = { blur: jest.fn(), focus: jest.fn() };
  const focused = jest
    .spyOn(TextInput.State, 'currentlyFocusedInput')
    .mockReturnValue(input as unknown as ReturnType<typeof TextInput.State.currentlyFocusedInput>);
  const answer = await ask(question);
  await act(() => {
    dialogs.cancelAll();
  });
  await advanceTime(1000);
  expect(screen.queryByText(question.title)).toBeNull();
  expect(answer).toHaveBeenCalledWith(false);
  expect(input.focus).not.toHaveBeenCalled();
  focused.mockRestore();
});

test('화면을 감싼 상자는 Android가 합치지 않습니다(합치면 열고 닫을 때 입력 칸의 초점이 풀립니다)', async () => {
  await showHost();
  expect(screen.getByTestId('screen').parent?.props).toMatchObject({
    collapsable: false,
    importantForAccessibility: 'auto',
  });
});
