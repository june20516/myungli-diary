import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
  setFontScale,
} from '../../../support/design-harness';

import {
  GuideQuestionCard,
  GuideQuestionCardSkeleton,
  type GuideQuestionState,
} from '@/design/components/today/guide-question-card';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const questionText = '오늘 가장 오래 마음에 남은 장면은 무엇인가요?';
const WRITTEN = '오늘 일기를 썼어요';
const FULL = '오늘은 충분히 썼어요';
const onAction = jest.fn();

const card = (state: GuideQuestionState, reduceMotion = false, eyebrow?: string) => (
  <DesignHarness prefs={{ reduceMotion }}>
    <GuideQuestionCard
      state={state}
      question={{ segments: [{ text: questionText }] }}
      actionLabel="쓰기"
      onAction={onAction}
      questionSlotId="today.guide.question"
      actionSlotId="today.guide.cta"
      {...(eyebrow !== undefined && { eyebrow })}
    />
  </DesignHarness>
);
const seal = () => screen.queryByTestId('guide-question-seal', HIDDEN);
const sealFrame = () => animatedStyle(seal() as never);
const status = () => screen.queryByRole('status');
const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');

beforeEach(() => {
  jest.useFakeTimers();
  jest.replaceProperty(Platform, 'OS', 'ios');
  setFontScale(1);
  onAction.mockClear();
  announce.mockClear();
});
afterEach(() => {
  jest.useRealTimers();
});

test('쓰기 전: 채운 버튼이고 도장과 상태가 없습니다', async () => {
  await render(card('before', false, '오늘의 질문'));
  expect(screen.getByText('오늘의 질문')).toBeOnTheScreen();
  expect(screen.getByLabelText('일기 질문')).toBeOnTheScreen();
  expect(flatStyle(screen.getByTestId('today.guide.cta')).backgroundColor).toBe(
    colors.actionPrimary,
  );
  expect(flatStyle(screen.getByLabelText(questionText))).toMatchObject({
    color: colors.textPrimary,
  });
  expect(seal()).toBeNull();
  expect(status()).toBeNull();
});

test('쓴 뒤: 글자만 있는 버튼 뒤에 옅은 도장이 있고 질문이 옅어집니다', async () => {
  await render(card('after'));
  expect(flatStyle(screen.getByText('쓰기'))).toMatchObject({ color: colors.sealOnSoft });
  expect(flatStyle(screen.getByLabelText(questionText))).toMatchObject({
    color: colors.textSecondary,
  });
  const drawn = within(seal() as never).getByTestId('seal-soft', HIDDEN);
  expect(flatStyle(drawn)).toMatchObject({ width: 52, height: 52 });
  // 처음부터 쓴 상태면 움직이지도 알리지도 않습니다.
  expect(sealFrame().opacity ?? 1).toBe(1);
  expect(status()).toHaveProp('accessibilityLabel', WRITTEN);
  expect(status()).toHaveProp('accessibilityLiveRegion', 'none');
  expect(announce).not.toHaveBeenCalled();
});

test.each(['before', 'after'] as const)('%s: 버튼을 누르면 한 번 부릅니다', async (state) => {
  await render(card(state));
  await fireEvent.press(screen.getByRole('button', { name: '쓰기' }));
  expect(onAction).toHaveBeenCalledTimes(1);
});

test('다 채운 날은 누를 수 없고 도장은 남습니다', async () => {
  await render(card('full'));
  const button = screen.getByRole('button', { name: '쓰기' });
  expect(button).toBeDisabled();
  await fireEvent.press(button);
  expect(onAction).not.toHaveBeenCalled();
  expect(flatStyle(screen.getByText('쓰기'))).toMatchObject({ color: colors.disabledFg });
  expect(seal()).not.toBeNull();
  expect(status()).toHaveProp('accessibilityLabel', WRITTEN);
  expect(announce).not.toHaveBeenCalled();
});

test('일기를 쓰고 돌아오면 도장이 찍히고 한 번 알립니다', async () => {
  await render(card('before'));
  await screen.rerender(card('after'));
  expect(sealFrame().opacity).toBeCloseTo(0);
  await advanceTime(100);
  expect(sealFrame().opacity).toBeGreaterThan(0);
  await advanceTime(1000);
  expect(sealFrame().opacity).toBeCloseTo(1);
  await screen.rerender(card('after'));
  expect(announce.mock.calls.map(([label]) => label)).toEqual([WRITTEN]);
});

test('동작 줄이기면 크기는 그대로 투명도로만 나타납니다', async () => {
  await render(card('before', true));
  await screen.rerender(card('after', true));
  expect(sealFrame().opacity).toBeCloseTo(0);
  expect(JSON.stringify(sealFrame().transform ?? [])).not.toMatch(/"scale":(?!1[,}])/);
});

test('쓰기 전으로 돌아가면 도장이 옅어지다 사라지고 알리지 않습니다', async () => {
  await render(card('after'));
  await screen.rerender(card('before'));
  expect(status()).toBeNull();
  await advanceTime(100);
  const { opacity } = sealFrame();
  expect(opacity).toBeGreaterThan(0);
  expect(opacity).toBeLessThan(1);
  await advanceTime(1000);
  expect(seal()).toBeNull();
  expect(announce).not.toHaveBeenCalled();
});

test('다 채우면 더 쓸 수 없음을 한 번 알리고 도장을 다시 찍지 않습니다', async () => {
  await render(card('after'));
  await screen.rerender(card('full'));
  expect(sealFrame().opacity ?? 1).toBe(1);
  await screen.rerender(card('full'));
  expect(announce.mock.calls.map(([label]) => label)).toEqual([FULL]);
  await screen.rerender(card('after'));
  expect(status()).toHaveProp('accessibilityLabel', WRITTEN);
  expect(announce).toHaveBeenCalledTimes(1);
});

test('쓰기 전에서 바로 다 채우면 둘을 이어 알립니다', async () => {
  await render(card('before'));
  await screen.rerender(card('full'));
  expect(announce.mock.calls.map(([label]) => label)).toEqual([`${WRITTEN}, ${FULL}`]);
});

test('불러오는 중: 머리글, 질문 두 줄, 버튼', async () => {
  await render(
    <DesignHarness>
      <GuideQuestionCardSkeleton />
    </DesignHarness>,
  );
  const bones = screen.getAllByTestId('skeleton-bone', HIDDEN).map(flatStyle);
  expect(bones).toHaveLength(4);
  expect(bones[0]?.width).toBe('40%');
  expect(bones[3]?.height).toBe(52);
});
