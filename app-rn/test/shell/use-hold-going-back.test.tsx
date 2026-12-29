import { type NavigationAction, useNavigation } from 'expo-router';
import { act, screen } from 'expo-router/testing-library';
import { useLayoutEffect, useState } from 'react';
import { Text } from 'react-native';

import { mockBackButton } from '../support/back-button';
import { startApp } from '../support/router-harness';

import { useHoldGoingBack } from '@/shell/use-hold-going-back';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

let back: ReturnType<typeof mockBackButton>;
beforeEach(() => {
  jest.useFakeTimers();
  back = mockBackButton();
});
afterEach(() => {
  jest.useRealTimers();
});

type PreventedListener = (event: { data: { action: NavigationAction } }) => void;

let notifyPrevented: PreventedListener;
let setBusy: (isBusy: boolean) => void;

function BusyScreen() {
  const [isBusy, set] = useState(true);
  const navigation = useNavigation();
  useLayoutEffect(() => {
    setBusy = set;
    const addListener = jest.spyOn(navigation, 'addListener');
    // 우리 훅의 것이 마지막에 더해집니다.
    notifyPrevented = (event) => {
      const listeners = addListener.mock.calls.filter(([type]) => type === 'removePrevented');
      (listeners.at(-1)?.[1] as unknown as PreventedListener)(event);
    };
  }, [navigation]);
  useHoldGoingBack(isBusy);
  return <Text testID="busy">처리 중</Text>;
}

const openBusyScreen = async () => {
  const app = await startApp('ready', { routes: { contact: BusyScreen } });
  await app.push('/contact');
  return app;
};

test('처리하는 동안 뒤로 갈 수 없고, 끝나면 갈 수 있습니다', async () => {
  await openBusyScreen();
  await back.press();
  expect(screen.getByTestId('busy')).toBeTruthy();
  await act(() => {
    setBusy(false);
  });
  await back.press();
  await act(() => jest.advanceTimersByTimeAsync(400));
  expect(screen.queryByTestId('busy')).toBeNull();
});

test('처리하는 동안에도 앱이 화면을 걷을 수 있습니다', async () => {
  const app = await openBusyScreen();
  await app.enter('signedOut');
  expect(app.location()).toBe('/welcome');
});

test('화면을 걷는 순간에 처리가 끝나, 막혔다는 알림이 늦게 와도 걷습니다', async () => {
  const app = await openBusyScreen();
  await act(() => {
    setBusy(false);
  });
  await act(() => {
    // 기기에서는 이동이 다른 렌더로 처리되어 이 순서로 옵니다(계정 삭제).
    notifyPrevented({
      data: { action: { type: 'REPLACE', payload: { name: 'calc-basis' } } },
    });
  });
  await act(() => jest.advanceTimersByTimeAsync(400));
  expect(app.location()).toBe('/calc-basis');
});
