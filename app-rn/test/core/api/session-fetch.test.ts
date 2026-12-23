import {
  createRecordingServer,
  jsonResponse,
  pathOfRequest,
  problemResponse,
  tokenPair,
} from '../../support/fake-server';

import { OfflineError, TimeoutError } from '@/core/api/app-error';
import { createAppApi } from '@/core/api/client';
import { REQUEST_TIMEOUT_MS, sendRequest } from '@/core/api/session-fetch';
import { type AuthEvent, TokenStore } from '@/core/api/token-store';
import { createMemorySecureStore } from '@/core/storage/memory-secure-store';
import type { SecureStore } from '@/core/storage/secure-store';

const REFRESH = '/v1/auth/refresh';

let secure: SecureStore;
let tokens: TokenStore;
let events: AuthEvent[];

function useTokens(store: TokenStore) {
  tokens = store;
  events = [];
  tokens.subscribe((event) => events.push(event));
}

beforeEach(async () => {
  secure = createMemorySecureStore();
  useTokens(new TokenStore(secure));
  await tokens.save(tokenPair('old-access', 'old-refresh'));
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const apiOf = (
  send: (request: Request) => Promise<Response>,
  appCheckToken: string | null = 'app-check-token',
) =>
  createAppApi({
    baseUrl: 'https://api.test',
    tokens,
    appCheckToken: () => Promise.resolve(appCheckToken),
    language: () => 'ja',
    send,
  });

/** `new-access`만 받아들이고, 그 밖은 401 만료로 답하는 server. */
const expiringServer = (onRefresh: () => Response | Promise<Response>) =>
  createRecordingServer((request) => {
    if (pathOfRequest(request) === REFRESH) return onRefresh();
    return request.headers.get('Authorization') === 'Bearer new-access'
      ? jsonResponse({ ok: true })
      : problemResponse(401, 'auth.token_expired');
  });

const newTokens = () => jsonResponse(tokenPair('new-access', 'new-refresh'));
const slowly = async (response: () => Response) => {
  await wait(20);
  return response();
};

type Api = ReturnType<typeof apiOf>['api'];
const getThree = (api: Api) =>
  Promise.allSettled([
    api.GET('/v1/me'),
    api.GET('/v1/chart'),
    api.GET('/v1/glossary', { params: { query: { lang: 'ko' } } }),
  ]);

describe('access token이 만료되면', () => {
  test('동시 3건이 refresh 한 번으로 모두 성공합니다', async () => {
    const server = expiringServer(() => slowly(newTokens));

    const results = await getThree(apiOf(server.send).api);

    expect(results.map((result) => result.status)).toEqual(Array(3).fill('fulfilled'));
    expect(server.count(REFRESH)).toBe(1);
    expect(tokens.accessToken).toBe('new-access');
    expect(await tokens.refreshToken()).toBe('new-refresh');
    const refresh = server.requests.find((request) => pathOfRequest(request) === REFRESH);
    expect(refresh?.headers.has('Authorization')).toBe(false);
    expect(await refresh?.json()).toEqual({ refreshToken: 'old-refresh' });
  });

  test('다시 보낼 때 본문도 그대로입니다', async () => {
    const bodies: unknown[] = [];
    const server = expiringServer(newTokens);

    await apiOf(async (request) => {
      if (pathOfRequest(request) !== REFRESH) bodies.push(await request.clone().json());
      return server.send(request);
    }).api.PATCH('/v1/me/profile', { body: { honorific: '단비' } });

    expect(bodies).toEqual([{ honorific: '단비' }, { honorific: '단비' }]);
  });

  test.each(['auth.refresh_reused', 'auth.invalid'])(
    'refresh가 401 %s로 거부되면 로그아웃합니다',
    async (code) => {
      const server = expiringServer(() => problemResponse(401, code));

      await expect(apiOf(server.send).api.GET('/v1/me')).rejects.toMatchObject({ code });

      expect(events).toEqual(['signedOut']);
      expect(tokens.accessToken).toBeNull();
      expect(await tokens.refreshToken()).toBeNull();
    },
  );

  test('refresh의 401이 problem 형식이 아니어도 로그아웃합니다', async () => {
    const server = expiringServer(() => new Response('denied', { status: 401 }));

    await expect(apiOf(server.send).api.GET('/v1/me')).rejects.toMatchObject({ status: 401 });

    expect(events).toEqual(['signedOut']);
  });

  test.each([
    ['연결 오류', () => Promise.reject(new OfflineError()), { name: 'OfflineError' }],
    ['시간 초과', () => Promise.reject(new TimeoutError()), { name: 'TimeoutError' }],
    ['503', () => problemResponse(503, 'server.unavailable'), { status: 503 }],
    [
      '503 provider_unavailable',
      () => problemResponse(503, 'auth.provider_unavailable'),
      { code: 'auth.provider_unavailable' },
    ],
  ])('refresh가 %s면 토큰을 남기고 그 오류로 끝납니다', async (_, onRefresh, expected) => {
    const server = expiringServer(onRefresh);

    await expect(apiOf(server.send).api.GET('/v1/me')).rejects.toMatchObject(expected);

    expect(events).toEqual([]);
    expect(tokens.accessToken).toBe('old-access');
    expect(await tokens.refreshToken()).toBe('old-refresh');
  });

  test('다시 보낸 요청도 401이면 refresh를 되풀이하지 않습니다', async () => {
    const server = createRecordingServer((request) =>
      pathOfRequest(request) === REFRESH ? newTokens() : problemResponse(401, 'auth.token_expired'),
    );

    await expect(apiOf(server.send).api.GET('/v1/me')).rejects.toMatchObject({ status: 401 });

    expect(server.count(REFRESH)).toBe(1);
    expect(server.count('/v1/me')).toBe(2);
  });

  test('refresh가 끝난 뒤 늦게 온 401은 새 토큰으로 다시 보내기만 합니다', async () => {
    const server = createRecordingServer(async (request) => {
      if (pathOfRequest(request) === REFRESH) return newTokens();
      if (request.headers.get('Authorization') === 'Bearer new-access') return jsonResponse({});
      await wait(pathOfRequest(request) === '/v1/chart' ? 60 : 1);
      return problemResponse(401, 'auth.token_expired');
    });
    const { api } = apiOf(server.send);

    await Promise.all([api.GET('/v1/me'), api.GET('/v1/chart')]);

    expect(server.count(REFRESH)).toBe(1);
  });

  test('refresh가 연결 오류로 실패했으면 다음 401에서 다시 시도합니다', async () => {
    let refreshCalls = 0;
    const server = expiringServer(() => {
      refreshCalls += 1;
      return refreshCalls === 1 ? Promise.reject(new OfflineError()) : newTokens();
    });
    const { api } = apiOf(server.send);

    await expect(api.GET('/v1/me')).rejects.toBeInstanceOf(OfflineError);
    await expect(api.GET('/v1/me')).resolves.toMatchObject({ data: { ok: true } });

    expect(server.count(REFRESH)).toBe(2);
  });

  test('동시 3건의 refresh가 거부되면 모두 실패하고 로그아웃은 한 번입니다', async () => {
    const server = expiringServer(() => slowly(() => problemResponse(401, 'auth.refresh_reused')));

    const results = await getThree(apiOf(server.send).api);

    expect(results.map((result) => result.status)).toEqual(Array(3).fill('rejected'));
    expect(server.count(REFRESH)).toBe(1);
    expect(events).toEqual(['signedOut']);
  });

  test('refresh token이 없으면 로그아웃하고 401로 끝납니다', async () => {
    await secure.delete('auth.refresh');
    const server = expiringServer(newTokens);

    await expect(apiOf(server.send).api.GET('/v1/me')).rejects.toMatchObject({
      status: 401,
      code: 'auth.refresh_missing',
    });

    expect(events).toEqual(['signedOut']);
    expect(server.count(REFRESH)).toBe(0);
  });

  test('401을 받기 전에 로그아웃됐으면 다시 보내지 않습니다', async () => {
    const server = createRecordingServer(async () => {
      await tokens.signOut();
      return problemResponse(401, 'auth.token_expired');
    });

    await expect(apiOf(server.send).api.GET('/v1/me')).rejects.toMatchObject({ status: 401 });

    expect(server.requests).toHaveLength(1);
  });
});

describe('갱신하지 않는 실패', () => {
  test.each([
    [401, 'auth.invalid', []],
    [503, 'auth.provider_unavailable', []],
    [403, 'preview.used', []],
    [403, 'consent.required', ['consentRequired']],
  ])('%s %s', async (status, code, expectedEvents) => {
    const server = createRecordingServer(() => problemResponse(status, code));

    await expect(apiOf(server.send).api.GET('/v1/chart')).rejects.toMatchObject({ status, code });

    expect(server.requests).toHaveLength(1);
    expect(events).toEqual(expectedEvents);
    expect(tokens.accessToken).toBe('old-access');
  });

  test('apiWithoutRecovery는 토큰은 붙이되 갱신하지 않습니다', async () => {
    const server = expiringServer(newTokens);

    await expect(apiOf(server.send).apiWithoutRecovery.GET('/v1/me')).rejects.toMatchObject({
      code: 'auth.token_expired',
    });

    expect(server.requests).toHaveLength(1);
    expect(server.requests[0]?.headers.get('Authorization')).toBe('Bearer old-access');
  });

  test('304는 오류가 아닙니다', async () => {
    const server = createRecordingServer(() => new Response(null, { status: 304 }));

    const { response } = await apiOf(server.send).api.GET('/v1/glossary', {
      params: { query: { lang: 'ko' } },
    });

    expect(response.status).toBe(304);
  });
});

describe('다시 실행한 직후(refresh token만 있음)', () => {
  beforeEach(() => {
    useTokens(new TokenStore(secure));
  });

  test('동시 3건도 refresh 한 번 뒤에 bearer를 붙여 보냅니다', async () => {
    const server = expiringServer(() => slowly(newTokens));

    const results = await getThree(apiOf(server.send).api);

    expect(results.map((result) => result.status)).toEqual(Array(3).fill('fulfilled'));
    expect(server.count(REFRESH)).toBe(1);
    expect(server.count('/v1/me')).toBe(1);
  });

  test('로그인이 필요 없는 요청은 refresh하지 않습니다', async () => {
    const server = createRecordingServer(() => jsonResponse({}));

    await apiOf(server.send).api.GET('/v1/app-config');

    expect(server.count(REFRESH)).toBe(0);
  });

  test('refresh가 연결 오류면 원 요청을 보내지 않고 토큰을 남깁니다', async () => {
    const server = expiringServer(() => Promise.reject(new OfflineError()));

    await expect(apiOf(server.send).api.GET('/v1/me')).rejects.toBeInstanceOf(OfflineError);

    expect(events).toEqual([]);
    expect(await tokens.refreshToken()).toBe('old-refresh');
    expect(server.count('/v1/me')).toBe(0);
  });

  test('refresh가 거부되면 로그아웃하고 원 요청을 보내지 않습니다', async () => {
    const server = expiringServer(() => problemResponse(401, 'auth.refresh_reused'));

    await expect(apiOf(server.send).api.GET('/v1/me')).rejects.toMatchObject({ status: 401 });

    expect(events).toEqual(['signedOut']);
    expect(server.count('/v1/me')).toBe(0);
  });

  test('두 토큰이 모두 없으면 로그인이 필요한 요청은 보내지 않습니다', async () => {
    await secure.delete('auth.refresh');
    const server = createRecordingServer(() => jsonResponse({}));
    const { api } = apiOf(server.send);

    await expect(api.GET('/v1/me')).rejects.toMatchObject({ status: 401 });
    expect(server.requests).toHaveLength(0);

    await api.GET('/v1/app-config');
    expect(server.requests).toHaveLength(1);
  });
});

describe('공통 헤더', () => {
  const headersOf = async (appCheckToken: string | null) => {
    const server = createRecordingServer(() => jsonResponse({}));
    const { api } = apiOf(server.send, appCheckToken);
    await api.POST('/v1/preview', { body: {} as never });
    await api.POST('/v1/birth-hour', { body: {} as never });
    await api.GET('/v1/daily/{date}', { params: { path: { date: '2026-10-13' } } });
    return server.requests.map((request) => request.headers.get('X-Firebase-AppCheck'));
  };

  test('App Check 토큰은 계약이 요구하는 요청에만 붙습니다', async () => {
    expect(await headersOf('app-check-token')).toEqual([
      'app-check-token',
      'app-check-token',
      null,
    ]);
  });

  test('App Check 토큰을 받지 못하면 헤더 없이 보냅니다(#657)', async () => {
    expect(await headersOf(null)).toEqual([null, null, null]);
  });

  test('Accept-Language는 로그인과 상관없이 앱 언어입니다', async () => {
    const server = createRecordingServer(() => jsonResponse({}));
    const { api } = apiOf(server.send);

    await api.GET('/v1/app-config');
    await tokens.discardWithoutEvent();
    await api.GET('/v1/app-config');

    expect(server.requests.map((request) => request.headers.get('Accept-Language'))).toEqual([
      'ja',
      'ja',
    ]);
  });
});

describe('sendRequest', () => {
  const request = new Request('https://api.test/v1/me');
  const mockFetch = (fetchLike: typeof fetch) => {
    jest.spyOn(globalThis, 'fetch').mockImplementation(fetchLike);
  };
  /** 헤더와 본문의 앞부분만 보낸 응답. `end`가 그 뒤를 정합니다. */
  const partialResponse = (end: (body: ReadableStreamDefaultController) => void) =>
    new Response(
      new ReadableStream({
        start(body) {
          body.enqueue(new TextEncoder().encode('{"ok":'));
          end(body);
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  const stalled = () => partialResponse(() => undefined);

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('본문, status, 헤더를 그대로 돌려줍니다', async () => {
    mockFetch(() => Promise.resolve(problemResponse(503, 'server.unavailable')));

    const response = await sendRequest(request);

    expect(response.status).toBe(503);
    expect(response.headers.get('Content-Type')).toBe('application/problem+json');
    expect(await response.json()).toMatchObject({ code: 'server.unavailable' });
  });

  test.each([204, 304])('본문이 없는 %i도 돌려줍니다', async (status) => {
    mockFetch(() => Promise.resolve(new Response(null, { status })));

    expect((await sendRequest(request)).status).toBe(status);
  });

  test('답을 받지 못하면 OfflineError입니다', async () => {
    mockFetch(() => Promise.reject(new TypeError('Network request failed')));

    await expect(sendRequest(request)).rejects.toBeInstanceOf(OfflineError);
  });

  test('본문을 받다가 끊기면 OfflineError입니다', async () => {
    mockFetch(() =>
      Promise.resolve(
        partialResponse((body) => {
          body.error(new Error('connection reset'));
        }),
      ),
    );

    await expect(sendRequest(request)).rejects.toBeInstanceOf(OfflineError);
  });

  test('본문이 잘렸는데 오류가 없어도(iOS) OfflineError입니다', async () => {
    mockFetch(() =>
      Promise.resolve(
        new Response('{"ok":', { headers: { 'Content-Type': 'application/json; charset=utf-8' } }),
      ),
    );

    await expect(sendRequest(request)).rejects.toBeInstanceOf(OfflineError);
  });

  test('성공 응답이 JSON이 아니면 UnexpectedError입니다', async () => {
    mockFetch(() =>
      Promise.resolve(new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } })),
    );

    await expect(sendRequest(request)).rejects.toMatchObject({
      name: 'UnexpectedError',
      status: 200,
    });
  });

  test.each([
    ['답이 없으면', () => new Promise<Response>(() => undefined)],
    ['본문이 멈추면', () => Promise.resolve(stalled())],
  ])('%s 시간 제한에 요청을 끊고 TimeoutError입니다', async (_, respond) => {
    jest.useFakeTimers();
    let signal: AbortSignal | null | undefined;
    mockFetch((_input, init) => {
      signal = init?.signal;
      return respond();
    });

    const result = expect(sendRequest(request)).rejects.toBeInstanceOf(TimeoutError);
    await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
    await result;

    expect(signal?.aborted).toBe(true);
  });

  test('refresh의 본문이 멈춰도 다음 요청이 다시 갱신합니다', async () => {
    jest.useFakeTimers();
    let refreshCalls = 0;
    const server = expiringServer(() => {
      refreshCalls += 1;
      return refreshCalls === 1 ? stalled() : newTokens();
    });
    mockFetch((input) => server.send(input as Request));
    const { api } = apiOf(sendRequest);

    const first = expect(api.GET('/v1/me')).rejects.toBeInstanceOf(TimeoutError);
    await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
    await first;

    expect(await tokens.refreshToken()).toBe('old-refresh');
    await expect(api.GET('/v1/me')).resolves.toMatchObject({ data: { ok: true } });
    expect(refreshCalls).toBe(2);
  });
});
