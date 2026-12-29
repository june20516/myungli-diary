import { router } from 'expo-router';
import { act, fireEvent, screen, within } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { covers } from '../support/covers';
import { problemResponse } from '../support/fake-server';
import {
  endFlowTest,
  FULL_DRAFT,
  goTo,
  KOREAN_DEVICE,
  prepareFlowTest,
  press,
  problemText,
  savedDraft,
  withDraft,
} from '../support/onboarding';
import { openScenario, settleApp } from '../support/scenario-app';

import type { FakeServer } from '@/core/api/fake/fake-server';
import { messagesByLanguage } from '@/core/l10n/messages';
import type { AppEnvironment } from '@/shell/app-environment';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const { ko } = messagesByLanguage;
const AGREE = 'consent.cta.agree';
const DOCUMENTS = ['terms', 'privacy', 'age_14'] as const;
const rowId = (document: string) => `consent.required.label.${document}`;

beforeEach(prepareFlowTest);
afterEach(endFlowTest);

const open = (
  scenario: string,
  {
    hasInput = false,
    change,
  }: { hasInput?: boolean; change?: (server: FakeServer) => Partial<AppEnvironment> } = {},
) =>
  openScenario(
    scenario,
    (server) => ({ device: KOREAN_DEVICE, ...change?.(server) }),
    hasInput ? withDraft() : undefined,
  );

/** 카카오로 로그인해 동의 화면까지 갑니다. */
async function openAfterLogin(scenario: string, hasInput: boolean) {
  const app = await open(scenario, { hasInput });
  await goTo('login');
  await press('login.kakao');
  expect(screen.getByTestId('consent')).toBeTruthy();
  return app;
}
async function checkAll() {
  for (const document of DOCUMENTS) {
    if (screen.queryByTestId(rowId(document))) await press(rowId(document));
  }
}
const agreed = ({ server }: { server: FakeServer }) =>
  server.requestsOf('agreeConsents').map(({ body }) => body);

test('모두 체크해야 동의할 수 있고, 받아 둔 입력을 저장한 뒤 notify-ask로 갑니다', async () => {
  covers({ exits: ['consent>notify-ask'], decisions: ['D50'] });
  const app = await openAfterLogin('new-user', true);
  expectAppBarTitle('consent', ko.consentBarTitle);
  expect(screen.queryByRole('button', { name: ko.appBarBack })).toBeNull();
  for (const label of [
    ko.consentRequiredLabelTerms,
    ko.consentRequiredLabelPrivacy,
    ko.consentRequiredLabelAge,
  ]) {
    expect(screen.getByTestId(AGREE)).toBeDisabled();
    await fireEvent.press(screen.getByRole('checkbox', { name: label }));
  }
  expect(screen.getByTestId(AGREE)).toBeEnabled();
  await press(AGREE);
  expect(screen.getByTestId('notify-ask')).toBeTruthy();
  expect(agreed(app)).toEqual([
    { documents: DOCUMENTS.map((document) => ({ document, version: '2026-10-01' })) },
  ]);
  expect(app.server.requestsOf('createProfile')).toHaveLength(1);
  expect(await savedDraft(app)).toBeNull();
});

test('받아 둔 입력이 없으면 onboard-call부터 받습니다', async () => {
  covers({ exits: ['consent>onboard-call'] });
  const app = await openAfterLogin('new-user-signin', false);
  await checkAll();
  await press(AGREE);
  expect(screen.getByTestId('onboard-call')).toBeTruthy();
  expect(app.server.requestsOf('createProfile')).toHaveLength(0);
});

test('약관이 바뀌어 다시 동의하는 회원의 프로필은 덮어쓰지 않고, 남은 입력을 지웁니다', async () => {
  covers({ decisions: ['D50'] });
  const app = await open('consent-renewal', { hasInput: true });
  await checkAll();
  await press(AGREE);
  expect(screen.getByTestId('today')).toBeTruthy();
  expect(agreed(app)).toHaveLength(1);
  expect(app.server.requestsOf('createProfile')).toHaveLength(0);
  expect(await savedDraft(app)).toBeNull();
});

test('보기는 legal을 열고, 돌아오면 체크가 그대로입니다', async () => {
  covers({ exits: ['consent>legal'] });
  await open('consent-required');
  await press(rowId('terms'));
  const [, view] = screen.getAllByRole('link', { name: ko.consentView });
  if (!view) throw new Error('개인정보 처리방침의 보기가 없습니다');
  await fireEvent.press(view);
  await settleApp();
  expect(screen.getByTestId('legal')).toBeTruthy();
  await act(() => {
    router.back();
  });
  await settleApp();
  expect(screen.getByTestId(rowId('terms'))).toBeChecked();
  expect(screen.getByTestId(rowId('privacy'))).not.toBeChecked();
});

test('만 14세 확인에는 보기가 없습니다(D127 ④)', async () => {
  await open('consent-required');
  const cards = screen.getAllByTestId('check-row');
  const hasView = cards.map((card) => within(card).queryByRole('link') !== null);
  expect(hasView).toEqual([true, true, false]);
});

test('동의하는 동안 버튼과 체크를 받지 않습니다', async () => {
  const app = await open('consent-required', {
    change: (server) => ({
      send: (request) =>
        request.url.endsWith('/consents') ? new Promise(() => undefined) : server.send(request),
    }),
  });
  await checkAll();
  await press(AGREE);
  expect(screen.getByTestId(AGREE)).toBeDisabled();
  expect(screen.getByRole('button', { name: ko.actionBusy })).toBeTruthy();
  expect(screen.getByTestId(rowId('terms'))).toBeDisabled();
  expect(agreed(app)).toHaveLength(0);
});

test('그사이 버전이 바뀌었으면 새 문서를 받아 체크를 풀고 알립니다', async () => {
  covers({ states: ['consent:error'] });
  const app = await open('consent-mismatch');
  await checkAll();
  await press(AGREE);
  expect(screen.getByRole('alert', { name: ko.errorConsentVersionMismatch })).toBeTruthy();
  for (const document of DOCUMENTS) {
    expect(screen.getByTestId(rowId(document))).not.toBeChecked();
  }
  expect(screen.getByTestId(AGREE)).toBeDisabled();
  await checkAll();
  await press(AGREE);
  expect(agreed(app).at(-1)).toMatchObject({
    documents: [{ version: '2026-10-10' }, { version: '2026-10-01' }, { version: '2026-10-01' }],
  });
});

test('저장한 입력이 거절되면 onboard-call이 이유를 보이고 입력은 남습니다', async () => {
  const app = await openAfterLogin('profile-invalid', true);
  await checkAll();
  await press(AGREE);
  expect(screen.getByTestId('onboard-call')).toBeTruthy();
  expect(screen.getByLabelText(problemText('ko', 'birth.invalid'))).toBeTruthy();
  expect(app.server.requestsOf('createProfile')).toHaveLength(1);
  expect(screen.getByDisplayValue('별님')).toBeTruthy();
  expect(await savedDraft(app)).toEqual(FULL_DRAFT);
});

test('저장이 통신 실패면 onboard-call이 한 번 더 저장하고, 그다음은 버튼으로 저장합니다', async () => {
  const app = await openAfterLogin('profile-save-unavailable', true);
  await checkAll();
  await press(AGREE);
  expect(screen.getByTestId('onboard-call')).toBeTruthy();
  expect(app.server.requestsOf('createProfile')).toHaveLength(2);
  expect(screen.getByLabelText(ko.errorServiceUnavailable)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: ko.onboardingNext }));
  await settleApp();
  expect(screen.getByTestId('notify-ask')).toBeTruthy();
  expect(app.server.requestsOf('createProfile')).toHaveLength(3);
});

test('동의한 뒤 진입 계산이 실패하면 알리고, 다시 누르면 이어 갑니다', async () => {
  let isDown = false;
  const app = await open('consent-renewal', {
    change: (server) => ({
      send: async (request) => {
        if (isDown && request.url.endsWith('/v1/me')) {
          isDown = false;
          return problemResponse(503, 'service.unavailable');
        }
        return server.send(request);
      },
    }),
  });
  await checkAll();
  isDown = true;
  await press(AGREE);
  expect(screen.getByRole('alert', { name: ko.errorServiceUnavailable })).toBeTruthy();
  await press(AGREE);
  expect(screen.getByTestId('today')).toBeTruthy();
  expect(agreed(app)).toHaveLength(2);
});
