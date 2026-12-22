import { act, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Text } from 'react-native';

import { animatedStyle, DesignHarness } from '../../../support/design-harness';

import { SeepOnChange, SeepPresence } from '@/design/components/feedback/seep-presence';
import type { MotionPrefs } from '@/design/interaction/motion-prefs';

const advance = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });

const opacity = () => animatedStyle(screen.getByTestId('seep')).opacity;

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('SeepPresence', () => {
  const presence = (props: { present: boolean; animateInitial?: boolean; onGone?: () => void }) => (
    <DesignHarness>
      <SeepPresence testID="seep" {...props}>
        <Text>내용</Text>
      </SeepPresence>
    </DesignHarness>
  );

  test('처음부터 보이면 스며 나타납니다', async () => {
    await render(presence({ present: true }));
    await advance(40);
    expect(opacity()).toBeLessThan(1);
    await advance(400);
    expect(opacity()).toBe(1);
  });

  test('animateInitial이 false면 처음에는 다 나타난 상태이고, 나중에 생긴 것은 스밉니다', async () => {
    await render(presence({ present: true, animateInitial: false }));
    expect(opacity()).toBe(1);
    await advance(40);
    expect(opacity()).toBe(1);

    await screen.unmount();
    await render(presence({ present: false, animateInitial: false }));
    expect(screen.queryByText('내용')).toBeNull();
    await screen.rerender(presence({ present: true, animateInitial: false }));
    await advance(40);
    expect(opacity()).toBeLessThan(1);
  });

  test('false가 되면 스며 사라진 뒤 자리를 비우고 onGone을 부릅니다', async () => {
    const onGone = jest.fn();
    await render(presence({ present: true, onGone }));
    await advance(400);
    await screen.rerender(presence({ present: false, onGone }));
    await advance(100);
    expect(screen.getByText('내용')).toBeOnTheScreen();
    expect(opacity()).toBeLessThan(1);
    await advance(200);
    expect(screen.queryByText('내용')).toBeNull();
    expect(onGone).toHaveBeenCalledTimes(1);
  });

  test('사라지는 도중에 다시 보이면 그대로 남습니다', async () => {
    const onGone = jest.fn();
    await render(presence({ present: true, onGone }));
    await advance(400);
    await screen.rerender(presence({ present: false, onGone }));
    await advance(100);
    await screen.rerender(presence({ present: true, onGone }));
    await advance(400);
    expect(opacity()).toBe(1);
    expect(onGone).not.toHaveBeenCalled();
  });
});

describe('SeepOnChange', () => {
  let mounts = 0;
  function Child() {
    const [mount] = useState(() => (mounts += 1));
    return <Text testID="child">{String(mount)}</Text>;
  }
  const onChange = (changeKey: string, prefs: Partial<MotionPrefs> = {}) => (
    <DesignHarness prefs={prefs}>
      <SeepOnChange testID="seep" changeKey={changeKey}>
        <Child />
      </SeepOnChange>
    </DesignHarness>
  );

  test('처음과 같은 key에서는 움직이지 않습니다', async () => {
    await render(onChange('a'));
    expect(opacity()).toBe(1);
    await screen.rerender(onChange('a'));
    await advance(40);
    expect(opacity()).toBe(1);
  });

  test.each([false, true])(
    'key가 바뀌면 다시 스미고 자식 상태는 남습니다(동작 줄이기 %s)',
    async (reduceMotion) => {
      await render(onChange('a', { reduceMotion }));
      const before = mounts;
      await screen.rerender(onChange('b', { reduceMotion }));
      await advance(40);
      expect(opacity()).toBeLessThan(1);
      await advance(400);
      expect(opacity()).toBe(1);
      expect(screen.getByTestId('child')).toHaveTextContent(String(before));
    },
  );
});
