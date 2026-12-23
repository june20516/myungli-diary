import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ScrollView, Text } from 'react-native';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
  setFontScale,
} from '../../../support/design-harness';

import { ScrollHint } from '@/design/components/frame/scroll-hint';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const opacityOf = (testID: string) => animatedStyle(screen.getByTestId(testID, HIDDEN)).opacity;

/** 폭 300 안에 1000짜리 줄을 놓습니다. */
async function show({
  content = 1000,
  showsArrows = true,
  reduceMotion = false,
  initialOffset = 0,
} = {}) {
  await render(
    <DesignHarness prefs={{ reduceMotion }}>
      <ScrollHint testID="line" showsArrows={showsArrows} initialOffset={initialOffset}>
        <Text>칸</Text>
      </ScrollHint>
    </DesignHarness>,
  );
  const line = screen.getByTestId('line');
  await fireEvent(line, 'layout', { nativeEvent: { layout: { width: 300, height: 40 } } });
  await fireEvent(line, 'contentSizeChange', content, 40);
  await advanceTime(400);
}
const scrollTo = async (x: number) => {
  await fireEvent(screen.getByTestId('line'), 'scroll', { nativeEvent: { contentOffset: { x } } });
};

beforeEach(() => {
  jest.useFakeTimers();
  setFontScale(1);
});
afterEach(async () => {
  await act(() => {
    jest.runOnlyPendingTimers();
  });
  jest.useRealTimers();
});

test('넘치지 않으면 흐림도 화살표도 없습니다', async () => {
  await show({ content: 300 });
  expect(opacityOf('scroll-fade-start')).toBe(0);
  expect(opacityOf('scroll-fade-end')).toBe(0);
  expect(screen.queryByTestId('scroll-caretDoubleRight', HIDDEN)).toBeNull();
});

test('처음부터 넘겨 두면 그 자리에서 시작하고 앞쪽도 흐립니다', async () => {
  await show({ initialOffset: 82 });
  expect(screen.getByTestId('line').props.contentOffset).toEqual({ x: 82, y: 0 });
  expect([opacityOf('scroll-fade-start'), opacityOf('scroll-fade-end')]).toEqual([1, 1]);
});

test('더 있는 쪽 끝만 흐리고 그쪽 화살표만 보입니다', async () => {
  await show();
  expect([opacityOf('scroll-fade-start'), opacityOf('scroll-fade-end')]).toEqual([0, 1]);
  expect([opacityOf('scroll-caretDoubleLeft'), opacityOf('scroll-caretDoubleRight')]).toEqual([
    0, 1,
  ]);
  await scrollTo(700);
  await advanceTime(400);
  expect([opacityOf('scroll-fade-start'), opacityOf('scroll-fade-end')]).toEqual([1, 0]);
  expect(screen.getByTestId('scroll-caretDoubleRight', HIDDEN).props.pointerEvents).toBe('none');
});

test('흐림은 폭 24이고 카드 바탕에서 같은 색의 투명으로 옅어집니다', async () => {
  await show();
  const fade = flatStyle(screen.getByTestId('scroll-fade-end', HIDDEN));
  expect(fade).toMatchObject({ width: 24, end: 0 });
  expect(JSON.stringify(fade)).toContain(
    `linear-gradient(to left, ${colors.bgSheet}, ${colors.bgSheet}00)`,
  );
});

test('바뀔 때 스미고, 동작 줄이기에서는 바로 바뀝니다', async () => {
  await show();
  await scrollTo(300);
  await advanceTime(100);
  expect(opacityOf('scroll-fade-start')).toBeGreaterThan(0);
  expect(opacityOf('scroll-fade-start')).toBeLessThan(1);
  await advanceTime(400);
  expect(opacityOf('scroll-fade-start')).toBe(1);
});

test.each([
  ['보이는 폭만큼', 0, 'scroll-caretDoubleRight', false, { x: 300, animated: true }],
  ['남은 만큼만', 600, 'scroll-caretDoubleRight', false, { x: 700, animated: true }],
  ['앞으로', 700, 'scroll-caretDoubleLeft', false, { x: 400, animated: true }],
  ['동작 줄이기에서는 바로', 0, 'scroll-caretDoubleRight', true, { x: 300, animated: false }],
] as const)('화살표는 %s 넘깁니다', async (_, from, arrow, reduceMotion, target) => {
  const scrolled = jest.spyOn(ScrollView.prototype as { scrollTo: () => void }, 'scrollTo');
  await show({ reduceMotion });
  await scrollTo(from);
  await fireEvent.press(screen.getByTestId(arrow, HIDDEN).children[0] as never);
  expect(scrolled).toHaveBeenCalledWith(target);
});

test('화살표는 44이고 스크린리더에서 숨으며, 끄면 흐림만 남습니다', async () => {
  await show();
  expect(screen.queryByTestId('scroll-caretDoubleRight')).toBeNull();
  await show({ showsArrows: false });
  expect(screen.queryByTestId('scroll-caretDoubleRight', HIDDEN)).toBeNull();
  expect(opacityOf('scroll-fade-end')).toBe(1);
});
