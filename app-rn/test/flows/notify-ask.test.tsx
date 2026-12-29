import { fireEvent, screen } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { covers } from '../support/covers';
import { problemResponse } from '../support/fake-server';
import { endFlowTest, KOREAN_DEVICE, prepareFlowTest } from '../support/onboarding';
import { openScenario, settleApp } from '../support/scenario-app';
import { scrollWheel } from '../support/wheel';

import { messagesByLanguage } from '@/core/l10n/messages';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const { ko } = messagesByLanguage;
const ALLOW = 'notify-ask.cta.allow';
const SKIP = 'notify-ask.cta.skip';

beforeEach(prepareFlowTest);
afterEach(endFlowTest);

const openNotifyAsk = (scenario = 'member-new-device') =>
  openScenario(scenario, { device: KOREAN_DEVICE });
type App = Awaited<ReturnType<typeof openNotifyAsk>>;

const press = async (testID: string) => {
  await fireEvent.press(screen.getByTestId(testID));
  await settleApp();
};
const registered = ({ server }: App) => server.requestsOf('registerDevice');
const saved = ({ server }: App) =>
  server.requestsOf('updateDeviceNotification').map(({ body }) => body);

test('허락하면 토큰으로 다시 등록하고, 고른 시각에 알림을 켠 뒤 today로 갑니다', async () => {
  covers({ exits: ['notify-ask>today'], decisions: ['D157'] });
  const app = await openNotifyAsk();
  expectAppBarTitle('notify-ask', ko.notifyAskBarTitle);
  expect(screen.queryByRole('button', { name: ko.appBarBack })).toBeNull();
  await scrollWheel('time-picker-hour', 7);
  await scrollWheel('time-picker-minute', 6);
  await settleApp();
  const before = registered(app).length;
  await press(ALLOW);
  expect(registered(app)).toHaveLength(before + 1);
  expect(registered(app).at(-1)?.body).toMatchObject({ fcmToken: 't1' });
  expect(saved(app)).toEqual([{ status: 'enabled', time: '07:30' }]);
  expect(screen.getByTestId('today')).toBeTruthy();
});

test('저장하는 동안 두 버튼 모두 받지 않습니다', async () => {
  await openScenario('member-new-device', (server) => ({
    device: KOREAN_DEVICE,
    send: (request) =>
      request.method === 'PUT' && request.url.endsWith('/notification')
        ? new Promise(() => undefined)
        : server.send(request),
  }));
  await press(SKIP);
  expect(screen.getByTestId(ALLOW)).toBeDisabled();
  expect(screen.getByTestId(SKIP)).toBeDisabled();
});

test('시각은 08:00에서 시작합니다', async () => {
  const app = await openNotifyAsk();
  await press(ALLOW);
  expect(saved(app)).toEqual([{ status: 'enabled', time: '08:00' }]);
});

test.each([
  ['거절하면', { isGranted: false }],
  ['허락했지만 토큰이 없으면', { currentToken: null }],
])('%s 다시 등록하지 않고 알림을 끕니다', async (_, change) => {
  const app = await openNotifyAsk();
  Object.assign(app.push, change);
  const before = registered(app).length;
  await press(ALLOW);
  expect(registered(app)).toHaveLength(before);
  expect(saved(app)).toEqual([{ status: 'disabled' }]);
  expect(screen.getByTestId('today')).toBeTruthy();
});

test('건너뛰면 권한을 묻지 않고 알림을 끕니다', async () => {
  const app = await openNotifyAsk();
  const ask = jest.spyOn(app.push, 'requestPermission');
  await press(SKIP);
  expect(ask).not.toHaveBeenCalled();
  expect(saved(app)).toEqual([{ status: 'disabled' }]);
  expect(screen.getByTestId('today')).toBeTruthy();
});

test('등록이 실패하면 알리고, 다시 누르면 같은 키로 보냅니다', async () => {
  const app = await openNotifyAsk('notify-register-unavailable');
  await press(ALLOW);
  expect(screen.getByRole('alert', { name: ko.errorServiceUnavailable })).toBeTruthy();
  await press(ALLOW);
  const keys = registered(app).map(({ headers }) => headers.get('Idempotency-Key'));
  expect(keys.at(-1)).toBe(keys.at(-2));
  expect(screen.getByTestId('today')).toBeTruthy();
});

test('등록한 뒤 저장만 실패했으면 다시 등록하지 않습니다', async () => {
  const app = await openNotifyAsk('notify-save-unavailable');
  await press(ALLOW);
  expect(screen.getByRole('alert')).toBeTruthy();
  const before = registered(app).length;
  await press(ALLOW);
  expect(registered(app)).toHaveLength(before);
  expect(saved(app)).toHaveLength(2);
  expect(screen.getByTestId('today')).toBeTruthy();
});

test('저장한 뒤 진입 계산이 실패하면 알리고, 다시 누르면 다시 등록하지 않고 이어 갑니다', async () => {
  let isDown = false;
  const app = await openScenario('member-new-device', (server) => ({
    device: KOREAN_DEVICE,
    send: (request) => {
      if (!isDown || !request.url.endsWith('/v1/me')) return server.send(request);
      isDown = false;
      return Promise.resolve(problemResponse(503, 'service.unavailable'));
    },
  }));
  isDown = true;
  await press(ALLOW);
  expect(screen.getByRole('alert', { name: ko.errorServiceUnavailable })).toBeTruthy();
  const before = registered(app).length;
  await press(ALLOW);
  expect(registered(app)).toHaveLength(before);
  expect(screen.getByTestId('today')).toBeTruthy();
});

test('예상 밖 오류는 알리고 요약만 보고합니다', async () => {
  const app = await openNotifyAsk();
  jest.spyOn(app.push, 'requestPermission').mockRejectedValue(new TypeError('비밀'));
  await press(ALLOW);
  expect(screen.getByRole('alert', { name: ko.errorUnexpected })).toBeTruthy();
  expect(app.reporter.errors).toEqual([{ errorType: 'TypeError' }]);
});
