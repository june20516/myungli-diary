import { fireEvent, render, screen } from '@testing-library/react-native';
import { type ReactNode, useState } from 'react';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
} from '../../../support/design-harness';

import { CheckCard, checkStroke, InlineCheck } from '@/design/components/input/check-row';
import { haptics } from '@/design/interaction/haptics';
import { lightColors as colors, motion } from '@/design/tokens/gen/tokens';

const TERMS = '이용약관 동의';
const HIDDEN = { includeHiddenElements: true };
const onChange = jest.fn();
const onView = jest.fn();
let vibrate: jest.SpyInstance;

const show = (children: ReactNode, reduceMotion = false) =>
  render(<DesignHarness prefs={{ reduceMotion }}>{children}</DesignHarness>);

function Terms({ initial = false }: { initial?: boolean }) {
  const [isChecked, setIsChecked] = useState(initial);
  return (
    <CheckCard
      label={TERMS}
      isChecked={isChecked}
      onChange={(next) => {
        onChange(next);
        setIsChecked(next);
      }}
      view={{ label: '보기', onPress: onView }}
    />
  );
}

const row = () => screen.getByRole('checkbox', { name: TERMS });
const box = () => animatedStyle(screen.getByTestId('check-row-box', HIDDEN));
beforeEach(() => {
  jest.useFakeTimers();
  onChange.mockClear();
  onView.mockClear();
  vibrate = jest.spyOn(haptics, 'selection').mockImplementation(() => undefined);
  vibrate.mockClear();
});
afterEach(() => {
  jest.useRealTimers();
});

test('줄을 누르면 반대 값을 알리고 진동합니다', async () => {
  await show(<Terms />);
  expect(row()).not.toBeChecked();
  await fireEvent.press(row());
  expect(onChange).toHaveBeenLastCalledWith(true);
  expect(row()).toBeChecked();
  await fireEvent.press(row());
  expect(onChange).toHaveBeenLastCalledWith(false);
  expect(vibrate).toHaveBeenCalledTimes(2);
});

test('보기는 따로 눌리는 48 크기의 링크이고 체크를 바꾸지 않습니다', async () => {
  await show(<Terms />);
  const link = screen.getByRole('link', { name: '보기' });
  expect(flatStyle(link)).toMatchObject({ minWidth: 48, minHeight: 48 });
  await fireEvent.press(link);
  expect(onView).toHaveBeenCalledTimes(1);
  expect(onChange).not.toHaveBeenCalled();
  expect(vibrate).not.toHaveBeenCalled();
});

test('보기가 없으면 링크를 그리지 않습니다', async () => {
  await show(<CheckCard label={TERMS} isChecked onChange={onChange} />);
  expect(screen.queryByRole('link')).toBeNull();
});

test('카드는 시트 바탕이고, 인라인은 바탕 없이 48까지 눌립니다', async () => {
  await show(<Terms />);
  expect(flatStyle(screen.getByTestId('check-row')).backgroundColor).toBe(colors.bgSheet);
  await screen.unmount();
  await show(<InlineCheck label="모름" isChecked={false} onChange={onChange} />);
  const inline = screen.getByRole('checkbox', { name: '모름' });
  expect(screen.queryByTestId('check-row')).toBeNull();
  expect(flatStyle(inline).minHeight).toBe(44);
  expect(inline.props.hitSlop).toMatchObject({ top: 2, bottom: 2 });
});

test('켜면 상자가 바로 차고, 끄면 체크가 지워진 뒤 빕니다', async () => {
  await show(<Terms />);
  expect(box().backgroundColor).toBe('transparent');
  await fireEvent.press(row());
  await advanceTime(motion.short / 4);
  expect(box().backgroundColor).toBe(colors.actionPrimary);
  await advanceTime(motion.short);

  await fireEvent.press(row());
  await advanceTime(motion.short / 4);
  expect(box().backgroundColor).toBe(colors.actionPrimary);
  await advanceTime(motion.short + 50);
  expect(box().backgroundColor).toBe('transparent');
});

test('동작 줄이기면 체크가 바로 바뀝니다', async () => {
  await show(<Terms initial />, true);
  expect(box().backgroundColor).toBe(colors.actionPrimary);
  await fireEvent.press(row());
  await advanceTime(20);
  expect(box().backgroundColor).toBe('transparent');
});

test('체크는 긋는 만큼 이어지고, 긋기 전에는 점도 남지 않습니다', () => {
  const none = checkStroke(0);
  expect(none.strokeOpacity).toBe(0);
  const half = checkStroke(0.3);
  expect(half.strokeOpacity).toBe(1);
  expect(half.strokeDashoffset).toBeGreaterThan(0);
  expect(half.strokeDashoffset).toBeLessThan(none.strokeDashoffset);
  expect(checkStroke(1).strokeDashoffset).toBeCloseTo(0);
});

test('바꿀 수 없으면 색을 빼고 누름을 받지 않습니다', async () => {
  await show(<CheckCard label={TERMS} isChecked />);
  expect(row()).toBeDisabled();
  await fireEvent.press(row());
  expect(vibrate).not.toHaveBeenCalled();
  expect(box().backgroundColor).toBe(colors.disabledFg);
  expect(flatStyle(screen.getByText(TERMS, HIDDEN))).toMatchObject({ color: colors.disabledFg });
});
