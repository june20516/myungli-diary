import { fireEvent, screen } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { inside } from '../support/chart-flow';
import { covers } from '../support/covers';
import { type Answer, isGet, openWithNetwork } from '../support/diary-flow';
import { jsonResponse, pathOfRequest, problemResponse } from '../support/fake-server';
import { endFlowTest, goTo, prepareFlowTest, press } from '../support/onboarding';
import { settleApp } from '../support/scenario-app';

import { messagesByLanguage } from '@/core/l10n/messages';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const { ko } = messagesByLanguage;
const IDENTITIES = '/v1/me/identities';

beforeEach(prepareFlowTest);
afterEach(endFlowTest);

async function openLoginMethods(answer?: Answer, scenario = 'member') {
  const app = await openWithNetwork(scenario, answer);
  await goTo('login-methods');
  return app;
}
const row = (provider: string) => inside('login-methods').getByTestId(`login-methods.${provider}`);
const pressRow = async (provider: string) => {
  await fireEvent.press(row(provider));
  await settleApp();
};
const providersOnScreen = () =>
  inside('login-methods')
    .getAllByTestId(/^login-methods\.(kakao|apple|google|line)$/)
    .map(({ props }) => props.testID as string);
const linkedTo = (...providers: string[]) =>
  jsonResponse({
    items: providers.map((provider) => ({ provider, linkedAt: '2026-10-01T00:00:00Z' })),
  });
/** 연결을 바꾸는 요청. */
const isChange = (request: Request) =>
  request.method !== 'GET' && pathOfRequest(request).startsWith(`${IDENTITIES}/`);

test('로그인 화면과 같은 순서로 줄을 보이고, 하나뿐인 연결은 뗄 수 없습니다', async () => {
  covers({ decisions: ['D85'] });
  await openLoginMethods();
  expectAppBarTitle('login-methods', ko.loginMethodsBarTitle);
  expect(providersOnScreen()).toHaveLength(4);
  expect(providersOnScreen()[0]).toBe('login-methods.kakao');
  expect(screen.getByTestId('login-methods.last.notice')).toBeTruthy();
  await pressRow('kakao');
  expect(screen.queryByTestId('login-methods.unlink.confirm')).toBeNull();
});

test('붙이면 목록에 생기고, 그 뒤에는 확인을 받아 뗍니다', async () => {
  covers({ decisions: ['D82'] });
  const { server, tokens } = await openLoginMethods();
  const refreshToken = await tokens.refreshToken();
  await pressRow('line');
  expect(server.requestsOf('linkIdentity')).toHaveLength(1);
  expect(screen.queryByTestId('login-methods.last.notice')).toBeNull();

  await pressRow('kakao');
  expect(screen.getByTestId('login-methods.unlink.confirm')).toBeTruthy();
  await press('dialog-cancel');
  expect(server.requestsOf('unlinkIdentity')).toHaveLength(0);
  await pressRow('kakao');
  await press('dialog-confirm');
  expect(server.requestsOf('unlinkIdentity')).toHaveLength(1);
  expect(screen.getByTestId('login-methods.last.notice')).toBeTruthy();
  expect(await tokens.refreshToken()).toBe(refreshToken);
});

test('붙이는 동안에는 다른 줄과 합치기를 누를 수 없습니다', async () => {
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  const { server } = await openLoginMethods((request, fake) =>
    isChange(request) ? released.then(() => fake.send(request)) : null,
  );
  await pressRow('line');
  await pressRow('google');
  await press('login-methods.merge.cta');
  expect(screen.getByTestId('login-methods')).toBeTruthy();
  release();
  await settleApp();
  expect(server.requestsOf('linkIdentity')).toHaveLength(1);
  expect(screen.queryByTestId('login-methods.last.notice')).toBeNull();
});

test('다른 계정이 쓰는 수단이면 알리기만 하고 남습니다', async () => {
  covers({ states: ['login-methods:error'] });
  await openLoginMethods();
  await pressRow('google');
  expect(screen.getByTestId('login-methods.in-use.body')).toBeTruthy();
  await press('dialog-confirm');
  expect(screen.queryByTestId('login-methods.in-use.body')).toBeNull();
  expect(screen.getByTestId('login-methods')).toBeTruthy();
  expect(screen.getByTestId('login-methods.last.notice')).toBeTruthy();
});

test('붙이거나 떼지 못하면 목록 위에 알리고, 다시 하면 알림을 걷습니다', async () => {
  covers({ states: ['login-methods:error'] });
  let isDown = true;
  await openLoginMethods((request) => {
    if (isGet(request, IDENTITIES)) return linkedTo('kakao', 'apple');
    return isDown && isChange(request) ? problemResponse(503, 'service.unavailable') : null;
  });
  await pressRow('line');
  expect(screen.getByLabelText(ko.loginMethodsErrorBodyLink)).toBeTruthy();
  await pressRow('kakao');
  await press('dialog-confirm');
  expect(screen.getByLabelText(ko.loginMethodsErrorBodyUnlink)).toBeTruthy();
  isDown = false;
  await pressRow('line');
  expect(screen.queryByTestId('login-methods.error.body')).toBeNull();
});

test('목록을 받지 못하면 오류를 보이고, 다시 시도하면 보입니다', async () => {
  covers({ states: ['login-methods:error'] });
  let isDown = true;
  await openLoginMethods((request) =>
    isDown && isGet(request, IDENTITIES) ? problemResponse(503, 'service.unavailable') : null,
  );
  expect(screen.queryByTestId('login-methods.kakao')).toBeNull();
  isDown = false;
  await fireEvent.press(inside('login-methods').getByRole('button', { name: ko.actionRetry }));
  await settleApp();
  expect(row('kakao')).toBeTruthy();
});

test('합치기에서 돌아오면 목록을 둔 채 다시 받습니다', async () => {
  covers({ exits: ['settings>login-methods', 'login-methods>account-merge'] });
  const back = prepareFlowTest();
  const { network } = await openWithNetwork();
  await goTo('settings');
  await press('settings.row.login-methods');
  expect(network.countOf(IDENTITIES)).toBe(1);
  await press('login-methods.merge.cta');
  expect(screen.getByTestId('account-merge')).toBeTruthy();

  network.answer = (request) => (isGet(request, IDENTITIES) ? linkedTo('kakao', 'line') : null);
  await back.press();
  await settleApp();
  expect(network.countOf(IDENTITIES)).toBe(2);
  expect(row('kakao')).toBeTruthy();
  expect(screen.queryByTestId('login-methods.last.notice')).toBeNull();
});
