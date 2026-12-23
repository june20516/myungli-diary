import { act, screen } from 'expo-router/testing-library';

import { mockAppResume } from '../support/app-resume';
import { type Answer, openWithNetwork } from '../support/diary-flow';
import { pathOfRequest, problemResponse } from '../support/fake-server';
import { countRows } from '../support/node-database';
import { endFlowTest, goTo, KOREAN_DEVICE, prepareFlowTest, press } from '../support/onboarding';
import { openScenario, settleApp } from '../support/scenario-app';

import { SECURE_KEYS, type SecureStore } from '@/core/storage/secure-store';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const MEMBER = '0b3f6a9e-6c1d-4f43-9a52-3c1e7d2b8a10';

let resume: ReturnType<typeof mockAppResume>;
beforeEach(() => {
  prepareFlowTest();
  resume = mockAppResume();
});
afterEach(endFlowTest);

const pendingIn = async (secureStore: SecureStore): Promise<unknown> =>
  JSON.parse((await secureStore.read(SECURE_KEYS.pendingRevocations)) ?? '[]');
const failing =
  (path: string, status: number, code: string): Answer =>
  (request) =>
    pathOfRequest(request) === path ? problemResponse(status, code) : null;

async function logOut() {
  await goTo('settings');
  await press('settings.row.logout');
  await press('dialog-confirm');
}

describe('끝내지 못한 세션(D157 ④)', () => {
  test('로그아웃을 server에 알리지 못하면 남겨 두고, 다음 실행 때 먼저 끝냅니다', async () => {
    const app = await openWithNetwork('member', failing('/v1/auth/logout', 503, 'unavailable'));
    await logOut();
    expect(screen.getByTestId('welcome')).toBeTruthy();
    expect(await pendingIn(app.secureStore)).toHaveLength(1);
    await screen.unmount();

    const paths: string[] = [];
    const next = await openScenario(
      'returning-user',
      (server) => ({
        device: KOREAN_DEVICE,
        send: (request) => {
          paths.push(pathOfRequest(request));
          return server.send(request);
        },
      }),
      ({ secureStore }) => secureStore.write(SECURE_KEYS.pendingRevocations, '["left"]'),
    );
    expect(paths.slice(0, 3)).toEqual(['/v1/auth/refresh', '/v1/auth/logout', '/v1/app-config']);
    expect(await pendingIn(next.secureStore)).toEqual([]);
  });

  test('로그인이 진입에서 멈춰 다시 로그인할 때, 끝내지 못한 앞 세션을 남깁니다', async () => {
    const { network, secureStore, tokens } = await openWithNetwork('returning-user');
    await goTo('login');
    network.answer = failing('/v1/me', 503, 'service.unavailable');
    await press('login.kakao');
    expect(await tokens.hasSession()).toBe(true);

    let isRevoking = true;
    network.answer = (request) => {
      if (pathOfRequest(request) !== '/v1/auth/logout' || !isRevoking) return null;
      isRevoking = false;
      return problemResponse(503, 'service.unavailable');
    };
    const write = jest.spyOn(secureStore, 'write');
    await press('login.kakao');
    expect(screen.getByTestId('today')).toBeTruthy();
    expect(write).toHaveBeenCalledWith(SECURE_KEYS.pendingRevocations, expect.any(String));
    // 이어지는 진입 계산이 끝냅니다.
    expect(await pendingIn(secureStore)).toEqual([]);
  });
});

describe('crash 보고의 계정(D64)', () => {
  test('회원으로 시작하면 계정 id를 잇고, 로그아웃하면 끊습니다', async () => {
    const { reporter } = await openWithNetwork();
    expect(reporter.userId).toBe(MEMBER);
    await resume();
    expect(reporter.userId).toBe(MEMBER);
    await logOut();
    expect(reporter.userId).toBeNull();
  });
});

describe('server가 세션을 거절하면', () => {
  test.each([
    ['시작 직후 토큰 재발급', '/v1/auth/refresh', 'auth.refresh_reused'],
    ['내 정보', '/v1/me', 'auth.token_invalid'],
  ])('%s에서 거절돼도 기기에 남은 것을 지우고 시작 화면을 엽니다', async (_, path, code) => {
    const { database, tokens, push } = await openScenario(
      'member',
      (server) => ({
        device: KOREAN_DEVICE,
        send: async (request) =>
          (await failing(path, 401, code)(request, server)) ?? server.send(request),
      }),
      (session) => {
        session.database.execSync(
          `INSERT INTO diary_drafts (account_id, date, body, updated_at) VALUES ('${MEMBER}', '2026-10-13', '초안', 0)`,
        );
        return Promise.resolve();
      },
    );
    expect(screen.getByTestId('welcome')).toBeTruthy();
    expect(await tokens.hasSession()).toBe(false);
    expect(countRows(database, 'diary_drafts')).toBe(0);
    expect(push.deletedTokens).toBe(1);
  });

  test('쓰는 중에 거절돼도 같습니다', async () => {
    const { database, tokens, reporter } = await openWithNetwork();
    expect(countRows(database, 'cached_responses')).toBeGreaterThan(0);
    await act(() => tokens.signOut());
    await settleApp();
    expect(screen.getByTestId('welcome')).toBeTruthy();
    expect(countRows(database, 'cached_responses')).toBe(0);
    expect(reporter.userId).toBeNull();
  });
});
