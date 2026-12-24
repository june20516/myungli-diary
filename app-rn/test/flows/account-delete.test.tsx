import { act, fireEvent, screen } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { inside } from '../support/chart-flow';
import { covers } from '../support/covers';
import { type Answer, openWithNetwork } from '../support/diary-flow';
import { pathOfRequest, problemResponse } from '../support/fake-server';
import {
  endFlowTest,
  goTo,
  prepareFlowTest,
  press,
  pressTwice,
  problemText,
} from '../support/onboarding';
import { settleApp } from '../support/scenario-app';

import { messagesByLanguage } from '@/core/l10n/messages';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const { ko } = messagesByLanguage;
const DELETE = 'account-delete.cta.delete';
const CONFIRM = 'account-delete.delete.confirm';

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
});
afterEach(endFlowTest);

async function openAccountDelete(answer?: Answer) {
  const app = await openWithNetwork('member', answer);
  await goTo('account-delete');
  return app;
}
const backButton = () => inside('account-delete').queryByLabelText(ko.appBarBack);
const goBack = async () => {
  await act(async () => {
    await back.press();
  });
  await settleApp();
};
const isDelete = (request: Request) =>
  request.method === 'DELETE' && pathOfRequest(request) === '/v1/me';

test('취소하면 지우지 않고, 확인하면 한 번 지운 뒤 이 기기에서만 로그아웃합니다(A73)', async () => {
  covers({ exits: ['account-delete>welcome'] });
  const { server, tokens } = await openAccountDelete();
  expectAppBarTitle('account-delete', ko.accountDeleteBarTitle);
  expect(screen.getByTestId('account-delete.title.head')).toBeTruthy();
  expect(screen.getByTestId('account-delete.data.body')).toBeTruthy();

  await press(DELETE);
  expect(screen.getByTestId(CONFIRM)).toBeTruthy();
  await press('dialog-cancel');
  expect(screen.queryByTestId(CONFIRM)).toBeNull();
  expect(server.requestsOf('deleteMe')).toHaveLength(0);

  await press(DELETE);
  await press('dialog-confirm');
  expect(screen.getByTestId('welcome')).toBeTruthy();
  expect(server.requestsOf('deleteMe')).toHaveLength(1);
  // 세션과 기기는 server가 계정과 함께 지웁니다.
  expect(server.requestsOf('logout')).toHaveLength(0);
  expect(server.requestsOf('deleteDevice')).toHaveLength(0);
  expect(await tokens.hasSession()).toBe(false);
});

test('지우지 못하면 알리고 남아 있어, 다시 지울 수 있습니다', async () => {
  covers({ states: ['account-delete:error'] });
  let hasFailed = false;
  const { server, tokens } = await openAccountDelete((request) => {
    if (hasFailed || !isDelete(request)) return null;
    hasFailed = true;
    return problemResponse(503, 'service.unavailable');
  });
  await press(DELETE);
  await press('dialog-confirm');
  expect(screen.getByText(problemText('ko', 'service.unavailable'))).toBeTruthy();
  expect(screen.getByTestId('account-delete')).toBeTruthy();
  expect(await tokens.hasSession()).toBe(true);

  await press(DELETE);
  await press('dialog-confirm');
  expect(screen.getByTestId('welcome')).toBeTruthy();
  expect(server.requestsOf('deleteMe')).toHaveLength(1);
});

test('빠르게 두 번 눌러도 확인은 하나이고, 지우는 동안에는 눌리지 않습니다', async () => {
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  const { server } = await openAccountDelete((request, fake) =>
    isDelete(request) ? released.then(() => fake.send(request)) : null,
  );
  await pressTwice(screen.getByTestId(DELETE));
  expect(screen.getAllByTestId(CONFIRM)).toHaveLength(1);
  await press('dialog-confirm');
  await fireEvent.press(inside('account-delete').getByTestId(DELETE));
  await settleApp();
  expect(screen.queryByTestId(CONFIRM)).toBeNull();

  release();
  await settleApp();
  expect(screen.getByTestId('welcome')).toBeTruthy();
  expect(server.requestsOf('deleteMe')).toHaveLength(1);
});

test('지우는 동안에는 뒤로 갈 수 없고, 지우지 못하면 다시 갈 수 있습니다', async () => {
  let fail: () => void = () => undefined;
  const failed = new Promise<Response>((resolve) => {
    fail = () => {
      resolve(problemResponse(503, 'service.unavailable'));
    };
  });
  await openAccountDelete((request) => (isDelete(request) ? failed : null));
  expect(backButton()).toBeTruthy();
  await press(DELETE);
  await press('dialog-confirm');
  expect(backButton()).toBeNull();
  await goBack();
  expect(screen.getByTestId('account-delete')).toBeTruthy();

  fail();
  await settleApp();
  expect(screen.getByText(problemText('ko', 'service.unavailable'))).toBeTruthy();
  expect(backButton()).toBeTruthy();
  await goBack();
  expect(screen.queryByTestId('account-delete')).toBeNull();
});
