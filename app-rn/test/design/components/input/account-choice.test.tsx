import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
} from '../../../support/design-harness';

import {
  AccountChoice,
  AccountChoiceSkeleton,
  type AccountKind,
} from '@/design/components/input/account-choice';
import { haptics } from '@/design/interaction/haptics';
import { patterns } from '@/design/interaction/patterns';

const HIDDEN = { includeHiddenElements: true };
const options = {
  current: { name: '달', saju: '양력 1990. 6. 15. 08:30' },
  other: { name: '별', saju: '음력 윤달 1990. 6. 15. 시간 모름' },
};
const CURRENT = '달, 현재 계정, 양력 1990. 6. 15. 08:30';
const onSelect = jest.fn();
let vibrate: jest.SpyInstance;

function Host({ initial, isLocked }: { initial: AccountKind | null; isLocked: boolean }) {
  const [selected, setSelected] = useState(initial);
  return (
    <AccountChoice
      options={options}
      selected={selected}
      onSelect={
        isLocked
          ? undefined
          : (kind) => {
              onSelect(kind);
              setSelected(kind);
            }
      }
      label="남길 프로필"
    />
  );
}
const show = (initial: AccountKind | null = null, isLocked = false) =>
  render(
    <DesignHarness>
      <Host initial={initial} isLocked={isLocked} />
    </DesignHarness>,
  );
const card = (kind: AccountKind) => screen.getByTestId(`account-choice-${kind}`);
const marks = () => screen.queryAllByTestId('account-choice-mark', HIDDEN);

/** 옆으로 옮겨진 거리(자기 너비의 %). */
function sideShift(mark: ReturnType<typeof card>): number {
  const steps = (animatedStyle(mark).transform ?? []) as { translateX?: string }[];
  return Number.parseFloat(steps.find(({ translateX }) => translateX)?.translateX ?? '');
}

beforeEach(() => {
  jest.useFakeTimers();
  onSelect.mockClear();
  vibrate = jest.spyOn(haptics, 'selection').mockImplementation(() => undefined);
  vibrate.mockClear();
});
afterEach(() => {
  jest.useRealTimers();
});

test('처음에는 어느 쪽도 고르지 않습니다', async () => {
  await show();
  expect(marks()).toHaveLength(0);
  expect(card('current')).not.toBeChecked();
  expect(card('other')).not.toBeChecked();
});

test('카드를 누르면 알리고 진동하며, 이미 고른 카드는 그대로입니다', async () => {
  await show();
  await fireEvent.press(card('other'));
  await fireEvent.press(card('other'));
  expect(onSelect).toHaveBeenCalledTimes(1);
  expect(onSelect).toHaveBeenCalledWith('other');
  expect(vibrate).toHaveBeenCalledTimes(1);
  expect(card('other')).toBeChecked();
});

test('묶음 이름과, 카드 안 글자를 위에서 아래로 읽습니다', async () => {
  await show();
  expect(screen.getByLabelText('남길 프로필').parent?.props.role).toBe('radiogroup');
  expect(screen.getByLabelText('남길 프로필').props.accessible).toBe(true);
  expect(screen.getByRole('radio', { name: CURRENT })).toBeOnTheScreen();
  expect(card('other').props.accessibilityLabel).toMatch(/^별, .+, 음력 윤달/);
});

test('바꾸면 앞의 표시가 사라지고 새 표시가 옆으로 움직이지 않고 스밉니다', async () => {
  await show();
  await fireEvent.press(card('current'));
  await advanceTime(patterns.appearSeep.duration + 50);
  await fireEvent.press(card('other'));
  await advanceTime(50);
  expect(marks()).toHaveLength(2);
  for (const mark of marks()) expect(sideShift(mark)).toBeCloseTo(0);
  await advanceTime(patterns.selectSeepSlide.duration + 50);
  expect(marks()).toHaveLength(1);
});

test('잠그면 누름을 받지 않고 모양은 그대로입니다', async () => {
  await show('current', true);
  await fireEvent.press(card('other'));
  expect(onSelect).not.toHaveBeenCalled();
  expect(card('current')).toBeChecked();
  expect(card('current')).toBeDisabled();
  const [mark] = marks();
  expect(mark && animatedStyle(mark).opacity).toBe(1);
});

test('불러오는 중에는 글자 없이 카드 두 장 자리만 보입니다', async () => {
  await render(
    <DesignHarness>
      <AccountChoiceSkeleton />
    </DesignHarness>,
  );
  expect(screen.getByRole('progressbar').props.accessibilityLabel).not.toBe('');
  const bones = screen.getAllByTestId('account-choice-bone', HIDDEN);
  expect(bones).toHaveLength(2);
  expect(bones.map((bone) => flatStyle(bone).padding)).toEqual([16, 16]);
  expect(screen.queryByText('달')).toBeNull();
});
