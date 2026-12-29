import { act, screen } from 'expo-router/testing-library';

import { covers } from '../support/covers';
import { FakePush } from '../support/fake-push';
import { endFlowTest, goTo, KOREAN_DEVICE, prepareFlowTest } from '../support/onboarding';
import { openScenario, settleApp } from '../support/scenario-app';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

beforeEach(prepareFlowTest);
afterEach(endFlowTest);

/** 앱을 알림으로 켭니다. */
function openFromPush(scenario: string, screenId: 'today' | 'calendar') {
  const push = new FakePush();
  push.initialScreen = screenId;
  return openScenario(scenario, { device: KOREAN_DEVICE, push });
}

test('꺼진 앱을 아침 알림으로 열면 today입니다', async () => {
  covers({ exits: ['system-push>today'], decisions: ['D50'] });
  await openFromPush('member', 'today');
  expect(screen.getByTestId('today')).toBeTruthy();
});

test('알림이 연 화면이 첫 화면이 아니어도 진입 계산 뒤 그 화면을 엽니다', async () => {
  await openFromPush('member', 'calendar');
  expect(screen.getByTestId('calendar')).toBeTruthy();
});

test('로그아웃 상태에서 알림으로 열면 welcome입니다', async () => {
  await openFromPush('new-user', 'today');
  expect(screen.getByTestId('welcome')).toBeTruthy();
  expect(screen.queryByTestId('today')).toBeNull();
});

test('켜져 있을 때 알림을 누르면 today로 갑니다', async () => {
  covers({ exits: ['system-push>today'] });
  const push = new FakePush();
  await openScenario('member', { device: KOREAN_DEVICE, push });
  await goTo('calendar');
  expect(screen.getByTestId('calendar')).toBeTruthy();
  await act(() => {
    push.tap('today');
  });
  await settleApp();
  expect(screen.getByTestId('today')).toBeTruthy();
});
