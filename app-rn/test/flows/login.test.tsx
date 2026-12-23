import { fireEvent, screen } from 'expo-router/testing-library';
import { Platform } from 'react-native';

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
import { appleReturnUrl, createDevSocialSdks } from '@/dev/dev-social-sdks';
import { type SocialSdks, SocialSignInCancelled } from '@/features/auth/model/social-sdks';
import { EMPTY_DRAFT } from '@/features/onboarding/model/onboarding-draft';
import type { AppEnvironment } from '@/shell/app-environment';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const { ko } = messagesByLanguage;
const KAKAO = 'login.kakao';
const NOTICE = 'login.discard.notice';

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
});
afterEach(endFlowTest);

/** 로그인 화면까지 갑니다. `hasInput`이면 온보딩 입력을 다 받아 둔 상태입니다. */
async function openLogin(
  scenario: string,
  {
    hasInput = false,
    change,
  }: { hasInput?: boolean; change?: (server: FakeServer) => Partial<AppEnvironment> } = {},
) {
  const app = await openScenario(
    scenario,
    (server) => ({ device: KOREAN_DEVICE, ...change?.(server) }),
    hasInput ? withDraft() : undefined,
  );
  await goTo('login');
  return app;
}
const withSdks = (sdks: Partial<SocialSdks>) => () => ({
  socialSdks: { ...createDevSocialSdks(), ...sdks },
});
const pressConfirm = async () => {
  await fireEvent.press(screen.getByRole('button', { name: ko.actionConfirm }));
  await settleApp();
};
const alertText = () => screen.getByRole('alert').props.accessibilityLabel as string;

test('새 계정은 받아 둔 입력을 남긴 채 consent로 갑니다', async () => {
  covers({ exits: ['login>consent'], decisions: ['D50'] });
  const app = await openLogin('new-user', { hasInput: true });
  expectAppBarTitle('login', ko.loginBarTitle);
  expect(screen.getByTestId('login.title.head')).toBeTruthy();
  expect(screen.getByTestId('login.title.body')).toBeTruthy();
  await press(KAKAO);
  expect(screen.getByTestId('consent')).toBeTruthy();
  expect(app.server.requestsOf('loginKakao')).toHaveLength(1);
  expect(app.server.requestsOf('createProfile')).toHaveLength(0);
  expect(await savedDraft(app)).toEqual(FULL_DRAFT);
});

test('프로필이 있는 계정은 광고 동의를 거쳐 today로 갑니다', async () => {
  covers({
    exits: ['login>ad-consent', 'ad-consent>today', 'login>today'],
    decisions: ['D53'],
  });
  const gather = jest.fn(() => Promise.resolve('personalized' as const));
  await openLogin('returning-user', { change: () => ({ adConsent: { gather } }) });
  expect(gather).not.toHaveBeenCalled();
  await press(KAKAO);
  expect(screen.getByTestId('today')).toBeTruthy();
  expect(gather).toHaveBeenCalledTimes(1);
  expect(screen.queryByTestId(NOTICE)).toBeNull();
});

test.each([
  ['확인을 누르면', pressConfirm],
  [
    '뒤로 가면',
    async () => {
      await back.press();
      await settleApp();
    },
  ],
])('프로필이 있는 계정에 받아 둔 입력은 안내를 보고 %s 지웁니다', async (_, close) => {
  const app = await openLogin('returning-user', { hasInput: true });
  await press(KAKAO);
  expect(screen.getByTestId(NOTICE)).toBeTruthy();
  expect(screen.getByText(ko.loginDiscardNotice)).toBeTruthy();
  expect(screen.getByTestId('login', { includeHiddenElements: true })).toBeTruthy();
  expect(await savedDraft(app)).toEqual(FULL_DRAFT);
  await close();
  expect(screen.getByTestId('today')).toBeTruthy();
  expect(await savedDraft(app)).toBeNull();
  expect(app.server.requestsOf('createProfile')).toHaveLength(0);
});

test('프로필이 있는지 확인하지 못하면 안내 없이 입력을 남깁니다', async () => {
  const app = await openLogin('returning-user', {
    hasInput: true,
    change: (server) => ({
      send: (request) =>
        request.url.endsWith('/v1/me')
          ? Promise.resolve(problemResponse(503, 'service.unavailable'))
          : server.send(request),
    }),
  });
  await press(KAKAO);
  expect(screen.queryByTestId(NOTICE)).toBeNull();
  expect(alertText()).toBe(ko.errorServiceUnavailable);
  expect(await savedDraft(app)).toEqual(FULL_DRAFT);
});

test('동의했고 프로필이 없으면 입력을 저장하고, 온보딩을 거치지 않고 notify-ask로 갑니다', async () => {
  covers({ exits: ['login>notify-ask'], decisions: ['D90'] });
  let finishSaving: () => void = () => undefined;
  const app = await openLogin('consented-no-profile', {
    hasInput: true,
    change: (server) => ({
      send: async (request) => {
        if (request.method === 'PUT' && request.url.endsWith('/v1/me/profile')) {
          await new Promise<void>((resolve) => (finishSaving = resolve));
        }
        return server.send(request);
      },
    }),
  });
  await press(KAKAO);
  // 진입 갈래는 이미 `profileRequired`지만, 저장이 끝날 때까지 로그인 화면입니다(A79).
  expect(app.server.requestsOf('getMe')).toHaveLength(2);
  expect(screen.getByTestId('login')).toBeTruthy();
  expect(screen.queryByTestId('onboard-call')).toBeNull();
  finishSaving();
  await settleApp();
  expect(screen.getByTestId('notify-ask')).toBeTruthy();
  expect(app.server.requestsOf('createProfile')).toHaveLength(1);
  expect(await savedDraft(app)).toBeNull();
});

test('저장한 입력이 거절되면 onboard-call이 이유를 보이고 입력은 남습니다', async () => {
  covers({ exits: ['login>onboard-call'], decisions: ['D90'] });
  const app = await openLogin('consented-profile-invalid', { hasInput: true });
  await press(KAKAO);
  expect(screen.getByTestId('onboard-call')).toBeTruthy();
  expect(screen.getAllByLabelText(problemText('ko', 'birth.invalid'))).toHaveLength(1);
  expect(app.server.requestsOf('createProfile')).toHaveLength(1);
  expect(await savedDraft(app)).toEqual(FULL_DRAFT);
});

test('입력을 다 받지 않았으면 저장하지 않고 onboard-call에서 이어 받습니다', async () => {
  const app = await openScenario(
    'consented-no-profile',
    { device: KOREAN_DEVICE },
    withDraft({ ...EMPTY_DRAFT, honorific: '별님' }),
  );
  await goTo('login');
  await press(KAKAO);
  expect(screen.getByTestId('onboard-call')).toBeTruthy();
  expect(app.server.requestsOf('createProfile')).toHaveLength(0);
});

test('제공자가 답하지 않으면 알리고, 다시 누르면 다시 요청합니다', async () => {
  covers({ states: ['login:error'] });
  const app = await openLogin('login-provider-down');
  await press(KAKAO);
  expect(alertText()).toBe(ko.errorAuthProviderUnavailable);
  expect(await app.tokens.hasSession()).toBe(false);
  await press(KAKAO);
  expect(app.server.requestsOf('loginKakao')).toHaveLength(2);
  expect(app.reporter.errors).toEqual([]);
});

test('로그인한 뒤 진입 계산이 실패하면 알리고, 다시 로그인하면 앞의 세션을 폐기합니다', async () => {
  covers({ states: ['login:error'] });
  const app = await openLogin('login-entry-unavailable');
  await press(KAKAO);
  expect(alertText()).toBe(ko.errorServiceUnavailable);
  expect(app.server.requestsOf('logout')).toHaveLength(0);
  const refreshToken = await app.tokens.refreshToken();
  await press(KAKAO);
  expect(app.server.requestsOf('logout').map(({ body }) => body)).toEqual([{ refreshToken }]);
  expect(screen.getByTestId('consent')).toBeTruthy();
});

test('앞의 세션을 폐기하지 못해도(만료) 로그아웃하지 않고 이어 갑니다', async () => {
  const app = await openLogin('login-entry-unavailable', {
    hasInput: true,
    change: (server) => ({
      send: (request) =>
        request.url.endsWith('/logout')
          ? Promise.resolve(problemResponse(401, 'auth.token_expired'))
          : server.send(request),
    }),
  });
  await press(KAKAO);
  await press(KAKAO);
  expect(screen.getByTestId('consent')).toBeTruthy();
  expect(app.server.requestsOf('refreshToken')).toHaveLength(0);
  expect(await savedDraft(app)).toEqual(FULL_DRAFT);
});

test('취소하면 server를 부르지 않고 알립니다', async () => {
  covers({ states: ['login:error'] });
  const app = await openLogin('new-user', {
    change: withSdks({ kakao: () => Promise.reject(new SocialSignInCancelled()) }),
  });
  await press(KAKAO);
  expect(alertText()).toBe(ko.loginCancelled);
  expect(app.server.requestsOf('loginKakao')).toHaveLength(0);
  expect(app.reporter.errors).toEqual([]);
});

test('SDK의 예상 밖 오류는 일반 오류로 알리고 요약만 보고합니다', async () => {
  const app = await openLogin('new-user', {
    change: withSdks({ kakao: () => Promise.reject(new TypeError('비밀')) }),
  });
  await press(KAKAO);
  expect(alertText()).toBe(ko.errorUnexpected);
  expect(app.reporter.errors).toEqual([{ errorType: 'TypeError' }]);
});

test('로그인하는 동안 누른 버튼은 처리 중이고 나머지는 꺼집니다', async () => {
  const app = await openLogin('new-user', {
    change: withSdks({ google: () => new Promise(() => undefined) }),
  });
  await press('login.google');
  for (const provider of ['kakao', 'line', 'google', 'apple']) {
    expect(screen.getByTestId(`login.${provider}`)).toBeDisabled();
  }
  expect(screen.getByRole('button', { name: ko.actionBusy })).toBeTruthy();
  expect(app.server.requestsOf('loginGoogle')).toHaveLength(0);
});

test('iOS의 Apple은 네이티브 로그인으로 보냅니다', async () => {
  const app = await openLogin('new-user');
  await press('login.apple');
  expect(app.server.requestsOf('loginApple')).toHaveLength(1);
  expect(app.server.requestsOf('completeAppleWebLogin')).toHaveLength(0);
});

describe('Android의 Apple 웹 로그인', () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'android');
  });

  test('교환 코드가 만료됐으면 알리고, 다시 누르면 처음부터 다시 엽니다', async () => {
    const openAppleWeb = jest.fn(createDevSocialSdks().openAppleWeb);
    const app = await openLogin('login-exchange-invalid', { change: withSdks({ openAppleWeb }) });
    await press('login.apple');
    expect(alertText()).toBe(ko.errorAuthExchangeInvalid);
    expect(app.server.requestsOf('completeAppleWebLogin')).toHaveLength(1);
    expect(await app.tokens.hasSession()).toBe(false);
    await press('login.apple');
    expect(openAppleWeb).toHaveBeenCalledTimes(2);
    const [first, second] = openAppleWeb.mock.calls.map(([query]) => query);
    expect(first?.nonce).not.toBe(second?.nonce);
  });

  test.each([
    ['user_cancelled_authorize', ko.appleWebErrorCancelled],
    ['provider_unavailable', ko.errorAuthProviderUnavailable],
    ['token_invalid', ko.errorAuthProviderTokenInvalid],
    ['server_error', ko.appleWebErrorOther],
  ])('%s로 돌아오면 server를 부르지 않고 알립니다', async (error, text) => {
    const app = await openLogin('new-user', {
      change: withSdks({
        openAppleWeb: ({ state = '' }) => Promise.resolve(appleReturnUrl({ state, error })),
      }),
    });
    await press('login.apple');
    expect(alertText()).toBe(text);
    expect(app.server.requestsOf('completeAppleWebLogin')).toHaveLength(0);
  });

  test('다른 state로 돌아오면 위조로 보고 쓰지 않습니다', async () => {
    const app = await openLogin('new-user', {
      change: withSdks({
        openAppleWeb: () =>
          Promise.resolve(appleReturnUrl({ state: 'forged', exchange: 'x'.repeat(43) })),
      }),
    });
    await press('login.apple');
    expect(alertText()).toBe(ko.appleWebErrorStateMismatch);
    expect(app.server.requestsOf('completeAppleWebLogin')).toHaveLength(0);
  });
});

test.each([
  ['ko', 'KR', ['kakao', 'line', 'google', 'apple']],
  ['ja', 'JP', ['line', 'kakao', 'google', 'apple']],
  ['en', 'US', ['google', 'kakao', 'line', 'apple']],
])('%s: 그 언어에서 많이 쓰는 제공자가 맨 위입니다', async (languageCode, region, order) => {
  await openScenario('new-user', {
    device: { ...KOREAN_DEVICE, locale: { languageCode, languageRegionCode: region } },
  });
  await goTo('login');
  const shown = screen.getAllByTestId(/^login\.(kakao|line|google|apple)$/);
  expect(shown.map(({ props }) => props.testID as string)).toEqual(
    order.map((provider) => `login.${provider}`),
  );
});
