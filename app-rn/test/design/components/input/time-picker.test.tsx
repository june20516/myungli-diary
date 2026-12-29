import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
  setFontScale,
} from '../../../support/design-harness';
import {
  scrollWheel,
  wheelActions,
  wheelCount,
  wheelOf,
  wheelScrollOf,
  wheelValue,
} from '../../../support/wheel';

import type { TimeParts } from '@/core/l10n/date-format';
import { BirthTimePicker, TimePicker } from '@/design/components/input/time-picker';
import { haptics } from '@/design/interaction/haptics';

const MERIDIEM = 'time-picker-meridiem';
const HOUR = 'time-picker-hour';
const MINUTE = 'time-picker-minute';
const WHEELS = [MERIDIEM, HOUR, MINUTE];
const NOTICE = '시간을 몰라도 괜찮아요.';

const onChange = jest.fn();
let vibrate: jest.SpyInstance;
beforeEach(() => {
  jest.useFakeTimers();
  setFontScale(1);
  onChange.mockClear();
  vibrate = jest.spyOn(haptics, 'selection').mockImplementation(() => undefined);
  vibrate.mockClear();
});
afterEach(() => {
  jest.useRealTimers();
});

interface Options {
  initial?: TimeParts;
  isUnknown?: boolean;
  hourName?: string;
}

function BirthHost({
  initial = { hour: 7, minute: 30 },
  isUnknown: initiallyUnknown = false,
  hourName,
}: Options) {
  const [value, setValue] = useState(initial);
  const [isUnknown, setIsUnknown] = useState(initiallyUnknown);
  return (
    <DesignHarness>
      <BirthTimePicker
        value={value}
        onChange={(next) => {
          onChange(next);
          setValue(next);
        }}
        isUnknown={isUnknown}
        onChangeUnknown={setIsUnknown}
        unknownNotice={NOTICE}
        hourName={hourName}
      />
    </DesignHarness>
  );
}

test('오전과 오후, 시, 분 휠이 따로 읽히고 분은 1분마다입니다', async () => {
  await render(<BirthHost />);
  expect(WHEELS.map((id) => wheelOf(id).props.accessibilityLabel as unknown)).toEqual([
    '오전 또는 오후',
    '시',
    '분',
  ]);
  expect(WHEELS.map(wheelValue)).toEqual(['오전', '7시', '30분']);
  expect(WHEELS.map(wheelCount)).toEqual([2, 12, 60]);
  expect(WHEELS.map(wheelActions)).toEqual([
    ['increment'],
    ['increment', 'decrement'],
    ['increment', 'decrement'],
  ]);
});

test.each([
  ['오전 10시 → 11시', 10, HOUR, 11, 11],
  ['오전 11시 → 오후', 11, MERIDIEM, 1, 23],
  ['오전 1시 → 12시', 1, HOUR, 0, 0],
  ['오후 1시 → 12시', 13, HOUR, 0, 12],
  ['오전 12시 → 오후', 0, MERIDIEM, 1, 12],
  ['오후 12시 → 오전', 12, MERIDIEM, 0, 0],
  ['오전 12시 → 1시', 0, HOUR, 1, 1],
  ['오후 12시 → 1시', 12, HOUR, 1, 13],
])('24시간 값: %s', async (_, hour, wheel, index, expected) => {
  await render(<BirthHost initial={{ hour, minute: 15 }} />);
  await scrollWheel(wheel, index);
  expect(onChange.mock.calls).toEqual([[{ hour: expected, minute: 15 }]]);
  expect(vibrate).toHaveBeenCalledTimes(1);
});

test('알림 시간은 5분마다이고 "모름"이 없습니다', async () => {
  await render(
    <DesignHarness>
      <TimePicker value={{ hour: 8, minute: 0 }} onChange={onChange} />
    </DesignHarness>,
  );
  expect(wheelCount(MINUTE)).toBe(12);
  await scrollWheel(MINUTE, 3);
  expect(onChange).toHaveBeenLastCalledWith({ hour: 8, minute: 15 });
  expect(screen.queryByRole('checkbox')).toBeNull();
});

describe('모름', () => {
  test('휠이 흐려지며 멈추고, 시진 대신 안내가 보입니다', async () => {
    await render(<BirthHost isUnknown hourName="사시" />);
    expect(wheelsLook()).toEqual({ opacity: 0.35, sigma: 1.5 });
    expect(WHEELS.map((id) => wheelScrollOf(id).props.scrollEnabled as unknown)).toEqual([
      false,
      false,
      false,
    ]);
    expect(wheelActions(HOUR)).toEqual([]);
    expect(screen.getByText(NOTICE)).toBeTruthy();
    expect(screen.queryByText('사시')).toBeNull();
  });

  test('켜고 끄면 진동하고, 끄면 휠이 깨어납니다', async () => {
    await render(<BirthHost />);
    await fireEvent.press(screen.getByRole('checkbox', { name: '모름' }));
    expect(vibrate).toHaveBeenCalledTimes(1);
    expect(wheelsLook().opacity).toBe(0.35);
    await fireEvent.press(screen.getByRole('checkbox', { name: '모름' }));
    expect(wheelsLook()).toEqual({ opacity: 1, sigma: 0 });
    expect(wheelScrollOf(HOUR).props.scrollEnabled).toBe(true);
  });

  const wheelsLook = () => {
    const wheels = screen.getByTestId('time-picker-wheels');
    return { opacity: flatStyle(wheels).opacity, sigma: wheels.props.sigma as unknown };
  };
});

describe('시진 확인 줄', () => {
  const show = (hourName?: string) => (
    <DesignHarness>
      <BirthTimePicker
        value={{ hour: 7, minute: 30 }}
        onChange={onChange}
        isUnknown={false}
        onChangeUnknown={onChange}
        unknownNotice={NOTICE}
        hourName={hourName}
        slotIds={{ hourName: 'onboard-time.hour.confirm' }}
      />
    </DesignHarness>
  );

  test('없으면 자리도 없습니다', async () => {
    await render(show());
    expect(screen.queryByTestId('onboard-time.hour.confirm')).toBeNull();
  });

  test('글만 바뀌면 다시 스미지 않습니다(F-030)', async () => {
    await render(show('사시'));
    await advanceTime(1000);
    await screen.rerender(show('오시'));
    expect(screen.queryByText('사시')).toBeNull();
    const after = screen.getByText('오시');
    expect(opacityAround(after)).toBe(1);
  });

  test('사라지는 동안 보이던 글이 남습니다', async () => {
    await render(show('사시'));
    await advanceTime(1000);
    await screen.rerender(show());
    expect(screen.getByText('사시')).toBeTruthy();
    await advanceTime(1000);
    expect(screen.queryByText('사시')).toBeNull();
  });

  /** 글을 감싼 움직이는 자리의 투명도. */
  function opacityAround(element: ReturnType<typeof screen.getByText>): unknown {
    for (let node = element.parent; node; node = node.parent) {
      const { opacity } = animatedStyle(node);
      if (opacity !== undefined) return opacity;
    }
    return undefined;
  }
});
