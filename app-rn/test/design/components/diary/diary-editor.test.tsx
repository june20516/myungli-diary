import { fireEvent, render, screen } from '@testing-library/react-native';
import * as ExpoHaptics from 'expo-haptics';
import { type ComponentProps, createRef, type ReactNode } from 'react';
import { AccessibilityInfo } from 'react-native';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
  setFontScale,
} from '../../../support/design-harness';
import { measureBoxes } from '../../../support/measure-layout';

import { calendarDate } from '@/core/clock/calendar-date';
import { DiaryEditor, type DiaryEditorHandle } from '@/design/components/diary/diary-editor';
import { DiaryPage } from '@/design/components/diary/diary-page';
import { DiaryPaperSkeleton } from '@/design/components/diary/diary-paper';
import { InputScrollView } from '@/design/elements/input-scroll-view';
import type { MotionPrefs } from '@/design/interaction/motion-prefs';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

jest.mock('expo-haptics');

const HIDDEN = { includeHiddenElements: true };
const date = calendarDate(2026, 10, 13);
const QUESTION = '오늘 눈길이 갔던 장면을 적어 볼까요?';
const SWAPPED = '오늘 들은 말 중에 기억에 남는 게 있나요?';
const INVITATION = '무엇을 쓸지 고민인가요?';
const PLACEHOLDER = '오늘 하루를 적어 보세요';
const textOf = (text: string) => ({ segments: [{ text }] });
const tag = (label: string) => ({ glyph: '貴', label, onPress: () => undefined });

type EditorProps = Partial<ComponentProps<typeof DiaryEditor>>;

const editor = (props: EditorProps = {}, prefs: Partial<MotionPrefs> = {}) => (
  <DesignHarness prefs={prefs}>
    <InputScrollView>
      <DiaryEditor date={date} placeholder={PLACEHOLDER} {...props} />
    </InputScrollView>
  </DesignHarness>
);
/** 새 일기의 종이. 뗀 상태에는 바꾸기와 떼기가 없습니다. */
const guided = (props: EditorProps = {}) =>
  editor({
    question: textOf(QUESTION),
    onAttach: () => undefined,
    ...(!props.isDetached && { onSwap: () => undefined, onDetach: () => undefined }),
    ...props,
  });

const show = (children: ReactNode) => render(<DesignHarness>{children}</DesignHarness>);
const input = () => screen.getByPlaceholderText(PLACEHOLDER);
const attached = () => screen.queryByTestId('diary-question-attached', HIDDEN);
const detached = () => screen.queryByTestId('diary-question-detached', HIDDEN);

beforeEach(() => {
  jest.useFakeTimers();
  setFontScale(1);
  measureBoxes({ top: 0, height: 64 });
  // RN의 시험 준비가 이미 대역으로 바꿔 두어, 앞 시험의 기록만 지웁니다.
  jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockClear();
  jest.mocked(ExpoHaptics.impactAsync).mockReset().mockResolvedValue();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('쓰는 종이', () => {
  test('본문은 여덟 줄부터이고 10000자까지 칩니다', async () => {
    const onChangeBody = jest.fn();
    await render(editor({ initialBody: '쓰던 글', onChangeBody }));
    expect(input().props).toMatchObject({
      value: '쓰던 글',
      multiline: true,
      placeholder: PLACEHOLDER,
    });
    const { minHeight, lineHeight } = flatStyle(input()) as Record<string, number>;
    expect(minHeight).toBeCloseTo((lineHeight ?? 0) * 8, 1);
    await fireEvent.changeText(input(), '새 글');
    expect(onChangeBody).toHaveBeenCalledWith('새 글');
    await fireEvent.changeText(input(), '글'.repeat(10_001));
    expect(onChangeBody).toHaveBeenLastCalledWith('글'.repeat(10_000));
  });

  test('본문 칸의 이름은 안내 글입니다. iOS는 비어 있을 때 안내 글을 스스로 읽어 이름을 뺍니다', async () => {
    await render(editor());
    expect(input().props.accessibilityLabel).toBeUndefined();
    await fireEvent.changeText(input(), '글');
    expect(input().props.accessibilityLabel).toBe(PLACEHOLDER);
  });

  test('날짜는 그리지 않고, 질문이 없으면 질문 자리도 없습니다', async () => {
    await render(editor({ isDetached: true, onAttach: () => undefined }));
    expect(screen.queryByText(/10월/, HIDDEN)).toBeNull();
    expect(attached()).toBeNull();
    expect(detached()).toBeNull();
  });

  test('빈 질문이면 질문 자리가 없습니다', async () => {
    await render(guided({ question: textOf(' ') }));
    expect(attached()).toBeNull();
  });

  test('도장 자리는 쓰는 중에도 비워 둡니다', async () => {
    await render(editor());
    expect(flatStyle(screen.getByTestId('diary-seal-room'))).toMatchObject({
      width: 64,
      height: 64,
      marginTop: 12,
      alignSelf: 'flex-end',
    });
    expect(screen.queryByTestId('seal-fill', HIDDEN)).toBeNull();
  });
});

describe('저장 순간', () => {
  async function save(prefs: Partial<MotionPrefs> = {}) {
    const ref = createRef<DiaryEditorHandle>();
    await render(editor({ ref }, prefs));
    const done = jest.fn();
    void ref.current?.playSaveSequence([tag('천을귀인')]).then(done);
    return done;
  }

  test('도장과 진동, 대표 태그가 차례로 나타납니다', async () => {
    const done = await save({ reduceMotion: true });
    await advanceTime(50);
    expect(screen.getByText('10.13', HIDDEN)).toBeTruthy();
    expect(ExpoHaptics.impactAsync).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('천을귀인', HIDDEN)).toBeNull();
    await advanceTime(2000);
    expect(screen.getByText('천을귀인', HIDDEN)).toBeTruthy();
    expect(done).toHaveBeenCalled();
  });
});

describe('질문 바꾸기와 떼기', () => {
  test('바꾸기 뒤에 떼기를 44 자리끼리 붙여 둡니다', async () => {
    const onSwap = jest.fn();
    const onDetach = jest.fn();
    await render(guided({ onSwap, onDetach }));
    const [swap, remove] = screen.getAllByRole('button');
    expect(swap).toHaveAccessibleName('질문 바꾸기');
    expect(remove).toHaveAccessibleName('질문 없이 쓰기');
    if (!swap || !remove) throw new Error('단추가 없습니다');
    for (const action of [swap, remove]) {
      expect(flatStyle(action)).toMatchObject({ width: 44, height: 44 });
    }
    await fireEvent.press(swap);
    await fireEvent.press(remove);
    expect([onSwap.mock.calls.length, onDetach.mock.calls.length]).toEqual([1, 1]);
  });

  test('고치는 중에는 단추가 없습니다', async () => {
    await render(editor({ question: textOf(QUESTION) }));
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByLabelText(QUESTION)).toBeTruthy();
  });

  test('바꾼 질문은 앞 질문과 겹쳐 스미고, 바뀌면 읽습니다', async () => {
    await render(guided());
    await screen.rerender(guided({ question: textOf(SWAPPED) }));
    await advanceTime(100);
    expect(screen.getByText(QUESTION, HIDDEN)).toBeTruthy();
    expect(screen.getByText(SWAPPED, HIDDEN)).toBeTruthy();
    expect(screen.getByLabelText(SWAPPED).props.accessibilityLiveRegion).toBe('polite');
    await advanceTime(400);
    expect(screen.queryByText(QUESTION, HIDDEN)).toBeNull();
  });

  test('권유 줄은 글자 그대로 읽는 버튼이고 "질문 추가"를 덧붙입니다', async () => {
    const onAttach = jest.fn();
    await render(guided({ isDetached: true, onAttach }));
    const line = screen.getByRole('button', { name: INVITATION });
    expect(line.props.accessibilityHint).toBe('질문 추가');
    expect(flatStyle(line).minHeight).toBe(44);
    expect(flatStyle(screen.getByText(INVITATION))).toMatchObject({ color: colors.inviteFg });
    await fireEvent.press(line);
    expect(onAttach).toHaveBeenCalledTimes(1);
  });

  test('누를 곳이 없으면 권유 줄은 꺼진 버튼입니다', async () => {
    await render(editor({ question: textOf(QUESTION), isDetached: true }));
    expect(screen.getByRole('button', { name: INVITATION })).toBeDisabled();
  });

  test('떼면 질문은 사라지고 권유 줄이 나타나며, 자리 높이는 권유 줄이 정합니다', async () => {
    await render(guided());
    await screen.rerender(guided({ isDetached: true }));
    await advanceTime(100);
    const [leaving, coming] = [attached(), detached()];
    if (!leaving || !coming) throw new Error('두 모습이 함께 보여야 합니다');
    expect(flatStyle(leaving).position).toBe('absolute');
    expect(flatStyle(coming).position).toBeUndefined();
    for (const side of [leaving, coming]) {
      expect(animatedStyle(side).opacity).toBeGreaterThan(0);
      expect(animatedStyle(side).opacity).toBeLessThan(1);
    }
    // 사라짐이 나타남보다 먼저 끝납니다.
    await advanceTime(150);
    expect(attached()).toBeNull();
    await advanceTime(200);
    expect(detached()).not.toBeNull();
  });

  test('사라지는 모습은 읽지도 누르지도 않습니다', async () => {
    await render(guided());
    await screen.rerender(guided({ isDetached: true }));
    await advanceTime(50);
    expect(screen.queryByLabelText(QUESTION)).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    await screen.rerender(guided());
    await advanceTime(50);
    expect(screen.getAllByLabelText(QUESTION)).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: '질문 없이 쓰기' })).toHaveLength(1);
  });

  test('떼거나 붙이면 스크린리더 초점을 옮기고, 붙인 질문은 다시 바꿀 때까지 알리지 않습니다', async () => {
    const focus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent');
    await render(guided());
    expect(focus).not.toHaveBeenCalled();
    await screen.rerender(guided({ isDetached: true }));
    expect(focus).toHaveBeenCalledTimes(1);
    await screen.rerender(guided());
    expect(focus).toHaveBeenCalledTimes(2);
    expect(screen.getByLabelText(QUESTION).props.accessibilityLiveRegion).toBe('none');
    await screen.rerender(guided({ question: textOf(SWAPPED) }));
    expect(screen.getByLabelText(SWAPPED).props.accessibilityLiveRegion).toBe('polite');
    expect(focus).toHaveBeenCalledTimes(2);
  });
});

describe('보는 종이', () => {
  test('날짜와 질문, 본문, 찍힌 도장, 대표 태그가 보입니다', async () => {
    await show(
      <DiaryPage
        date={date}
        body="회의에서 먼저 말을 꺼냈다."
        question={textOf(QUESTION)}
        tags={[tag('천을귀인'), tag('합')]}
      />,
    );
    expect(screen.getByText('2026년 10월 13일 화요일')).toBeTruthy();
    expect(screen.getByText(QUESTION)).toBeTruthy();
    expect(screen.getByText('회의에서 먼저 말을 꺼냈다.').props.selectable).toBe(true);
    expect(screen.getByText('10.13', HIDDEN)).toBeTruthy();
    expect(flatStyle(screen.getByTestId('diary-paper-tags'))).toMatchObject({ gap: 8 });
    expect(screen.queryByRole('button', { name: '질문 바꾸기' })).toBeNull();
  });

  test('질문과 태그가 없으면 자리도 없습니다', async () => {
    await show(<DiaryPage date={date} body="본문" />);
    expect(screen.queryByTestId('diary-quote-line', HIDDEN)).toBeNull();
    expect(screen.queryByTestId('diary-paper-tags', HIDDEN)).toBeNull();
  });
});

test('불러오는 중에는 쓰기에만 질문 두 줄이 있습니다', async () => {
  const bones = () => screen.getAllByTestId('skeleton-bone', HIDDEN).length;
  await show(<DiaryPaperSkeleton variant="edit" />);
  expect(bones()).toBe(7);
  await screen.unmount();
  await show(<DiaryPaperSkeleton variant="view" />);
  expect(bones()).toBe(5);
});
