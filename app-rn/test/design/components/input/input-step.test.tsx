import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
  setFontScale,
} from '../../../support/design-harness';

import { InputStep, StepNote } from '@/design/components/input/input-step';
import type { MotionPrefs } from '@/design/interaction/motion-prefs';

const HIDDEN = { includeHiddenElements: true };
const onPress = jest.fn();

beforeEach(() => {
  jest.useFakeTimers();
  setFontScale(1);
  onPress.mockClear();
});
afterEach(() => {
  jest.useRealTimers();
});

type Options = Partial<ComponentProps<typeof InputStep>> & { prefs?: Partial<MotionPrefs> };
const step = ({ prefs = {}, ...props }: Options = {}) => (
  <DesignHarness prefs={prefs}>
    <InputStep
      screenId="onboard-call"
      question="뭐라고 부를까요?"
      action={{ label: '다음', onPress }}
      {...props}
    >
      <View testID="input" />
    </InputStep>
  </DesignHarness>
);
const show = (options?: Options) => render(step(options));
const button = (name = '다음') => screen.getByRole('button', { name });

test('질문은 제목으로 읽히고, 도움말과 버튼이 있습니다', async () => {
  await show({ help: '실명이 아니어도 돼요' });
  expect(screen.getByRole('header', { name: '뭐라고 부를까요?' }).props.testID).toBe(
    'onboard-call.question.head',
  );
  expect(screen.getByText('실명이 아니어도 돼요')).toBeTruthy();
  await fireEvent.press(button());
  expect(onPress).toHaveBeenCalledTimes(1);
});

describe('오류', () => {
  test('바로 알리고 주 버튼을 끕니다', async () => {
    await show({ error: '범위를 벗어났어요' });
    expect(screen.getByRole('alert', { name: '범위를 벗어났어요' })).toBeTruthy();
    expect(button()).toBeDisabled();
  });

  test('풀리면 글이 남은 채 스며 사라지고 버튼이 켜집니다', async () => {
    await show({ error: '범위를 벗어났어요' });
    await advanceTime(1000);
    await screen.rerender(step());
    expect(screen.getByRole('alert', { name: '범위를 벗어났어요' })).toBeTruthy();
    expect(button()).toBeEnabled();
    await advanceTime(1000);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

test('할 일이 없으면 버튼이 꺼지고, 처리 중이면 그렇게 읽습니다', async () => {
  await show({ action: { label: '다음', onPress: undefined } });
  expect(button()).toBeDisabled();
  await screen.rerender(step({ action: { label: '다음', onPress, isLoading: true } }));
  expect(button('처리 중')).toBeDisabled();
});

describe('진행 막대', () => {
  const fill = () =>
    animatedStyle(screen.getByTestId('input-step-progress-fill', HIDDEN)).width as string;

  test('앞 단계에서 이번 단계까지 늘어나고 "4단계 중 2단계"로 읽힙니다', async () => {
    await show({ progress: { step: 2, stepCount: 4 } });
    expect(screen.getByLabelText('4단계 중 2단계')).toBeTruthy();
    expect(flatStyle(screen.getByTestId('input-step-progress')).height).toBe(3);
    await advanceTime(150);
    expect(parseFloat(fill())).toBeGreaterThan(25);
    expect(parseFloat(fill())).toBeLessThan(50);
    await advanceTime(300);
    expect(fill()).toBe('50%');
  });

  test('동작 줄이기면 바로 이번 단계입니다', async () => {
    await show({ progress: { step: 2, stepCount: 4 }, prefs: { reduceMotion: true } });
    await advanceTime(50);
    expect(fill()).toBe('50%');
  });

  test('한 번만 묻는 화면에는 없습니다', async () => {
    await show();
    expect(screen.queryByTestId('input-step-progress')).toBeNull();
  });
});

describe('아래 버튼 자리(V106)', () => {
  const setSafeBottom = (bottom: number) =>
    jest.mocked(useSafeAreaInsets).mockReturnValue({ top: 0, left: 0, right: 0, bottom });
  const actions = () => screen.getByTestId('input-step-actions');

  test.each([0, 24, 34, 48])('아래 안전 영역 %d 위로 16을 띄웁니다', async (safeBottom) => {
    setSafeBottom(safeBottom);
    await show();
    expect(flatStyle(actions())).toMatchObject({
      paddingHorizontal: 20,
      paddingBottom: safeBottom + 16,
    });
  });

  test('두 번째 버튼은 아래에 16을 띄워 둡니다', async () => {
    const onSkip = jest.fn();
    await show({ secondaryAction: { label: '나중에', onPress: onSkip } });
    await fireEvent.press(button('나중에'));
    expect(onSkip).toHaveBeenCalledTimes(1);
    await screen.rerender(step({ secondaryAction: { label: '나중에', onPress: undefined } }));
    expect(button('나중에')).toBeDisabled();
  });

  test('고르면 바로 넘어가는 단계에는 버튼이 없고 내용이 안전 영역 위 16까지 옵니다', async () => {
    setSafeBottom(34);
    await show({ action: undefined });
    expect(screen.queryByTestId('input-step-actions')).toBeNull();
    const content = screen.getByTestId('input').parent;
    expect(content && flatStyle(content).paddingBottom).toBe(50);
  });
});

test('소개는 질문과 입력에서 24씩 떨어집니다', async () => {
  await show({ preface: <StepNote text="한국 표준 시간으로 봐요" /> });
  const question = screen.getByRole('header', { name: '뭐라고 부를까요?' });
  expect(flatStyle(question).marginBottom).toBe(24);
  const preface = screen.getByText('한국 표준 시간으로 봐요').parent;
  expect(preface && flatStyle(preface).marginBottom).toBe(24);
});
