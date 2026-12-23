import { isRelayLabel } from '../../tool/e2e/staging/relay-core';
import { jsonResponse, pathOfRequest } from '../support/fake-server';
import { openNodeDatabase } from '../support/node-database';

import { prepareDatabase } from '@/core/storage/app-database';
import type { OpenDatabase } from '@/dev/dev-session';
import {
  expectRelayReady,
  loginThroughRelay,
  newRelayLabel,
  RELAY_URL,
  startStagingSession,
} from '@/dev/staging-session';

const openDatabase: OpenDatabase = () => {
  const database = openNodeDatabase(':memory:');
  prepareDatabase(database, 'test');
  return Promise.resolve(
    Object.assign(database, {
      closeAsync: () => {
        database.close();
        return Promise.resolve();
      },
    }),
  );
};

/** relay의 대역. `/session`이 받은 본문을 돌려줍니다. */
function fakeRelay(sessionAnswer = jsonResponse({ refreshToken: 'refresh' })) {
  const sessions: unknown[] = [];
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const request = input as Request;
    if (pathOfRequest(request) === '/ready') return jsonResponse({ ok: true });
    sessions.push(await request.json());
    return sessionAnswer;
  });
  return sessions;
}

afterEach(() => {
  jest.restoreAllMocks();
});

const start = (scenarioId: string) =>
  startStagingSession({ scenarioId, openDatabase, appCheckToken: () => Promise.resolve('token') });

test('label은 relay가 받는 형식이고 부를 때마다 다릅니다', () => {
  const label = newRelayLabel();

  expect(isRelayLabel(label)).toBe(true);
  expect(newRelayLabel()).not.toBe(label);
});

describe('시나리오의 계정 준비', () => {
  test.each(['new-user', 'overseas'])('%s는 계정을 만들지 않습니다', async (scenarioId) => {
    const sessions = fakeRelay();

    const { tokens, close } = await start(scenarioId);

    expect(sessions).toEqual([]);
    expect(await tokens.hasSession()).toBe(false);
    await close();
  });

  test('returning-user는 계정만 만들고 로그인하지 않습니다', async () => {
    const sessions = fakeRelay();

    const { tokens, close } = await start('returning-user');

    expect(sessions).toEqual([expect.objectContaining({ profile: true, adFreeDays: 0 })]);
    expect(await tokens.hasSession()).toBe(false);
    await close();
  });

  test.each([
    ['member', 0],
    ['reward-unlock', 0],
    ['evidence-unlocked', 1],
  ])('%s는 로그인한 채 시작합니다(광고 제거 %i일)', async (scenarioId, adFreeDays) => {
    const sessions = fakeRelay();

    const { tokens, close } = await start(scenarioId);

    expect(sessions).toEqual([expect.objectContaining({ profile: true, adFreeDays })]);
    expect(await tokens.refreshToken()).toBe('refresh');
    await close();
  });

  test('모르는 시나리오와 실패한 준비는 오류이고, 응답 본문은 남기지 않습니다', async () => {
    await expect(start('no-such')).rejects.toThrow('no-such');

    fakeRelay(jsonResponse({ code: 'secret-detail' }, 503));
    await expect(start('member')).rejects.toThrow(/^relay \/session 실패: 503$/);
  });
});

describe('로그인 돌리기', () => {
  const sent: Request[] = [];
  const send = loginThroughRelay('e2e1abcd', (request) => {
    sent.push(request);
    return Promise.resolve(jsonResponse({}));
  });
  beforeEach(() => {
    sent.length = 0;
  });
  const request = (method: string, path: string) =>
    new Request(`https://staging.example${path}`, {
      method,
      headers: { 'Accept-Language': 'ko', 'X-Firebase-AppCheck': 'token' },
      ...(method === 'POST' && { body: '{"idToken":"provider-token"}' }),
    });

  test.each(['kakao', 'line', 'google', 'apple'])(
    '%s 로그인은 label만 담아 relay로 보냅니다',
    async (provider) => {
      await send(request('POST', `/v1/auth/${provider}`));

      const [login] = sent;
      expect(login?.url).toBe(`${RELAY_URL}/login`);
      expect(await login?.json()).toEqual({ label: 'e2e1abcd' });
      expect(Object.fromEntries(login?.headers ?? [])).toEqual({
        'content-type': 'application/json',
      });
    },
  );

  test.each([
    ['POST', '/v1/auth/refresh'],
    ['POST', '/v1/auth/logout'],
    ['POST', '/v1/auth/apple/web'],
    ['POST', '/v1/auth/apple/callback'],
    ['GET', '/v1/auth/kakao'],
    ['POST', '/v1/me/consents'],
  ])('%s %s는 그대로 보냅니다', async (method, path) => {
    const original = request(method, path);

    await send(original);

    expect(sent).toEqual([original]);
  });
});

describe('relay 확인', () => {
  const answerWith = (answer: () => Promise<Response>) =>
    jest.spyOn(globalThis, 'fetch').mockImplementation(answer);

  test('200이면 통과합니다', async () => {
    answerWith(() => Promise.resolve(jsonResponse({})));
    await expect(expectRelayReady()).resolves.toBeUndefined();
  });

  test('아니면 실행 방법과 원인을 알립니다', async () => {
    answerWith(() => Promise.resolve(jsonResponse({}, 503)));
    await expect(expectRelayReady()).rejects.toThrow(/run\.sh --staging.*\(status 503\)/);

    answerWith(() => Promise.reject(new Error('Network request failed')));
    await expect(expectRelayReady()).rejects.toThrow('(Network request failed)');

    answerWith(() => new Promise<Response>(() => undefined));
    await expect(expectRelayReady(20)).rejects.toThrow('(timeout)');
  });
});
