import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
} from '../../../support/design-harness';

import { Segmented } from '@/design/components/input/segmented';
import { haptics } from '@/design/interaction/haptics';
import { patterns } from '@/design/interaction/patterns';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

type Gender = 'female' | 'male' | 'none';
const HIDDEN = { includeHiddenElements: true };
const items = [
  { value: 'female', label: '여성' },
  { value: 'male', label: '남성' },
  { value: 'none', label: '안 밝힘' },
] as const;

const onChange = jest.fn();
let vibrate: jest.SpyInstance;

function Host({ initial, isDisabled }: { initial: Gender | null; isDisabled: boolean }) {
  const [selected, setSelected] = useState(initial);
  return (
    <Segmented<Gender>
      items={items}
      selected={selected}
      onChange={
        isDisabled
          ? undefined
          : (next) => {
              onChange(next);
              setSelected(next);
            }
      }
      label="성별"
    />
  );
}

const show = (initial: Gender | null = 'female', isDisabled = false) =>
  render(
    <DesignHarness>
      <Host initial={initial} isDisabled={isDisabled} />
    </DesignHarness>,
  );
const radio = (name: string) => screen.getByRole('radio', { name });
const indicators = () => screen.queryAllByTestId('segmented-indicator', HIDDEN);
const labelColor = (text: string) => flatStyle(screen.getByText(text, HIDDEN));
const shiftOf = (indicator: ReturnType<typeof screen.getByTestId>) =>
  JSON.stringify(animatedStyle(indicator).transform);

beforeEach(() => {
  jest.useFakeTimers();
  onChange.mockClear();
  vibrate = jest.spyOn(haptics, 'selection').mockImplementation(() => undefined);
  vibrate.mockClear();
});
afterEach(() => {
  jest.useRealTimers();
});

test('다른 항목을 누르면 알리고 진동합니다', async () => {
  await show();
  await fireEvent.press(radio('남성'));
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenCalledWith('male');
  expect(vibrate).toHaveBeenCalledTimes(1);
});

test('이미 고른 항목은 눌러도 그대로입니다', async () => {
  await show();
  await fireEvent.press(radio('여성'));
  expect(onChange).not.toHaveBeenCalled();
  expect(vibrate).not.toHaveBeenCalled();
});

test('고를 수 없으면 색을 빼고 누름을 받지 않습니다', async () => {
  await show('female', true);
  expect(radio('남성')).toBeDisabled();
  await fireEvent.press(radio('남성'));
  expect(onChange).not.toHaveBeenCalled();
  expect(labelColor('여성')).toMatchObject({ color: colors.disabledFg });
});

test('묶음의 이름과 고른 항목을 읽습니다', async () => {
  await show();
  expect(screen.getByLabelText('성별').parent?.props.role).toBe('radiogroup');
  // iOS는 `accessible`인 요소의 이름만 읽습니다.
  expect(screen.getByLabelText('성별').props.accessible).toBe(true);
  expect(radio('여성')).toBeChecked();
  expect(radio('남성')).not.toBeChecked();
});

test('항목의 너비가 같고, 트랙은 40, 눌리는 높이는 44입니다', async () => {
  await show();
  for (const { label } of items) {
    expect(flatStyle(radio(label))).toMatchObject({ flex: 1, minHeight: 40 });
    expect(radio(label).props.hitSlop).toMatchObject({ top: 2, bottom: 2 });
  }
});

test('고른 글자만 표시 위의 색입니다', async () => {
  await show();
  expect(labelColor('여성')).toMatchObject({ color: colors.actionOnPrimary });
  expect(labelColor('남성')).toMatchObject({ color: colors.textSecondary });
});

test('처음부터 고른 항목은 움직이지 않습니다', async () => {
  await show();
  const [indicator] = indicators();
  expect(indicators()).toHaveLength(1);
  expect(indicator && animatedStyle(indicator).opacity).toBe(1);
});

test('처음 고르면 제자리에 나타나고, 그다음부터 미끄러집니다', async () => {
  await show(null);
  expect(indicators()).toHaveLength(0);
  expect(labelColor('여성')).toMatchObject({ color: colors.textSecondary });

  await fireEvent.press(radio('여성'));
  await advanceTime(100);
  const [first] = indicators();
  const still = first && shiftOf(first);
  await advanceTime(patterns.appearSeep.duration);
  expect(first && shiftOf(first)).toBe(still);

  await fireEvent.press(radio('안 밝힘'));
  await advanceTime(50);
  // 사라지는 표시와 들어오는 표시가 함께 보입니다.
  const [, incoming] = indicators();
  const early = incoming && shiftOf(incoming);
  await advanceTime(patterns.selectSeepSlide.duration + 50);
  expect(indicators()).toHaveLength(1);
  const [settled] = indicators();
  expect(settled && shiftOf(settled)).not.toBe(early);
  expect(settled && animatedStyle(settled).opacity).toBe(1);
});

test('긴 이름은 말줄임표 없이 잘립니다', async () => {
  await show();
  expect(screen.getByText('안 밝힘', HIDDEN).props).toMatchObject({
    numberOfLines: 1,
    ellipsizeMode: 'clip',
  });
});
