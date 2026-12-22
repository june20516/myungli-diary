import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
} from '../../../support/design-harness';

import { ReactionButton } from '@/design/components/sentence/reaction-button';
import { haptics } from '@/design/interaction/haptics';
import { patterns } from '@/design/interaction/patterns';

const HIDDEN = { includeHiddenElements: true };

function Host({ initial, onChange }: { initial: boolean; onChange: (isOn: boolean) => void }) {
  const [isOn, setIsOn] = useState(initial);
  return (
    <ReactionButton
      isOn={isOn}
      onChange={(next) => {
        onChange(next);
        setIsOn(next);
      }}
      label="이 문장 좋아요"
    />
  );
}

const onChange = jest.fn();
let vibrate: jest.SpyInstance;
const button = () => screen.getByRole('togglebutton', { name: '이 문장 좋아요' });
const seal = () => screen.queryByTestId('reaction-seal', HIDDEN);

const show = (initial = false) =>
  render(
    <DesignHarness>
      <Host initial={initial} onChange={onChange} />
    </DesignHarness>,
  );

beforeEach(() => {
  jest.useFakeTimers();
  onChange.mockClear();
  vibrate = jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
  vibrate.mockClear();
});
afterEach(() => {
  jest.useRealTimers();
});

test('켤 때만 진동하고, 바뀐 값을 알립니다', async () => {
  await show();
  await fireEvent.press(button());
  expect(onChange).toHaveBeenLastCalledWith(true);
  expect(vibrate).toHaveBeenCalledTimes(1);
  await fireEvent.press(button());
  expect(onChange).toHaveBeenLastCalledWith(false);
  expect(vibrate).toHaveBeenCalledTimes(1);
});

test('켜짐을 상태로 읽고, 44 크기로 오른쪽 끝에 놓입니다', async () => {
  await show(true);
  expect(button().props.accessibilityState).toEqual({ checked: true });
  expect(flatStyle(button())).toMatchObject({
    alignSelf: 'flex-end',
    width: 44,
    height: 44,
    marginTop: 8,
  });
});

test('처음 모습은 움직이지 않습니다', async () => {
  await show(true);
  const drawn = seal();
  expect(drawn && animatedStyle(drawn).opacity).toBe(1);
  await screen.unmount();
  await show(false);
  expect(seal()).toBeNull();
  expect(screen.getByTestId('reaction-heart', HIDDEN)).toBeOnTheScreen();
});

test('켜면 도장이 찍히고, 끄면 번지며 사라집니다', async () => {
  await show();
  await fireEvent.press(button());
  expect(screen.queryByTestId('reaction-heart', HIDDEN)).toBeNull();
  await advanceTime(patterns.sealStamp.duration + 50);
  const stamped = seal();
  expect(stamped && animatedStyle(stamped).opacity).toBe(1);

  await fireEvent.press(button());
  expect(seal()).not.toBeNull();
  await advanceTime(patterns.sealErase.duration + 100);
  expect(seal()).toBeNull();
});

test('키보드 초점이 오면 테두리가 두꺼워지며 나타나고, 떠나면 사라집니다', async () => {
  await show();
  expect(screen.queryByTestId('reaction-focus-ring')).toBeNull();
  await fireEvent(button(), 'focus');
  await advanceTime(patterns.focusRing.duration + 50);
  expect(animatedStyle(screen.getByTestId('reaction-focus-ring')).borderWidth).toBe(2);
  await fireEvent(button(), 'blur');
  await advanceTime(patterns.focusRing.duration + 100);
  expect(screen.queryByTestId('reaction-focus-ring')).toBeNull();
});
