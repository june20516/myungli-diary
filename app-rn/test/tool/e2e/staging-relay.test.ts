import {
  isRelayLabel,
  STAGING_REQUEST_TIMEOUT_MS,
  StagingRelay,
} from '../../../tool/e2e/staging/relay-core';
import { jsonResponse, pathOfRequest } from '../../support/fake-server';

const SECRET = 'secret-value-123';
const ACCOUNT_ID = '7b0c7d1e-0000-4000-8000-000000000001';
const DOCUMENTS = [
  { document: 'terms', version: '2026-10-01' },
  { document: 'privacy', version: '2026-10-02' },
];

const loginBody = (label: string, consentRequired = true) => ({
  tokens: {
    accessToken: `access-${label}`,
    accessTokenExpiresAt: '2026-11-04T10:00:00Z',
    refreshToken: `refresh-${label}`,
    refreshTokenExpiresAt: '2026-12-04T10:00:00Z',
  },
  isNewAccount: true,
  consentRequired,
});

const ME = { accountId: ACCOUNT_ID, consentRequired: true, requiredConsents: DOCUMENTS };

interface Call {
  readonly step: string;
  readonly headers: Headers;
  readonly body: unknown;
}
/** 요청에 답합니다. undefined면 정상 응답입니다. */
type Override = (call: Call) => Response | Promise<Response> | undefined;

/** staging server의 대역에 붙은 relay. */
function createRelay(override?: Override, timeoutMs?: number) {
  const calls: Call[] = [];
  const lines: string[] = [];
  const relay = new StagingRelay({
    apiBase: 'https://staging.example',
    secret: SECRET,
    log: (line) => lines.push(line),
    ...(timeoutMs !== undefined && { timeoutMs }),
    send: async (request) => {
      const source = await request.text();
      const call: Call = {
        step: `${request.method} ${pathOfRequest(request)}`,
        headers: request.headers,
        body: source ? JSON.parse(source) : undefined,
      };
      calls.push(call);
      return (await override?.(call)) ?? normalAnswer(call);
    },
  });
  const steps = () => calls.map(({ step }) => step);
  return { relay, calls, lines, steps };
}

function normalAnswer({ step, body }: Call): Response {
  switch (step) {
    case 'POST /test/v1/auth/login':
      return jsonResponse(loginBody((body as { label: string }).label));
    case 'GET /v1/me':
      return jsonResponse(ME);
    case 'PUT /v1/me/profile':
      return jsonResponse({});
    default:
      return new Response(null, { status: 204 });
  }
}

const failAt =
  (step: string, status: number, body: unknown): Override =>
  (call) =>
    call.step === step ? jsonResponse(body, status) : undefined;

const parse = (response: { body: string }) => JSON.parse(response.body) as unknown;

test('login은 비밀 헤더를 붙여 테스트 로그인으로 보내고 응답을 그대로 돌려줍니다', async () => {
  const { relay, calls, steps } = createRelay();

  const response = await relay.handle('POST', '/login', { label: 'e2eAbc' });

  expect(steps()).toEqual(['POST /test/v1/auth/login']);
  expect(calls[0]?.headers.get('X-Test-Login-Secret')).toBe(SECRET);
  expect(calls[0]?.body).toEqual({ label: 'e2eAbc' });
  expect(response.status).toBe(200);
  expect(parse(response)).toEqual(loginBody('e2eAbc'));
  expect(relay.labels).toEqual(['e2eAbc']);
});

test('label 형식이 틀리면 staging을 부르지 않고 400입니다', async () => {
  const { relay, calls } = createRelay();

  for (const label of ['bad-label', `e2e${'a'.repeat(30)}`, 'abc', '', 42]) {
    expect((await relay.handle('POST', '/login', { label })).status).toBe(400);
    expect((await relay.handle('POST', '/session', { label })).status).toBe(400);
  }
  expect(calls).toEqual([]);
  expect(relay.labels).toEqual([]);
  expect(isRelayLabel(`e2e${'a'.repeat(29)}`)).toBe(true);
});

test('session의 다른 값이 틀려도 staging을 부르지 않고 400입니다', async () => {
  const { relay, calls } = createRelay();

  for (const body of [
    { label: 'e2eBad', profile: 'yes' },
    { label: 'e2eBad', adFreeDays: -1 },
    { label: 'e2eBad', adFreeDays: 1.5 },
    'not an object',
  ]) {
    expect((await relay.handle('POST', '/session', body)).status).toBe(400);
  }
  expect(calls).toEqual([]);
});

test('session은 동의, 프로필, 광고 제거 기간을 차례로 부르고 refreshToken만 돌려줍니다', async () => {
  const { relay, calls, steps } = createRelay();

  const response = await relay.handle('POST', '/session', {
    label: 'e2eSes',
    profile: true,
    adFreeDays: 30,
  });

  expect(response.status).toBe(200);
  expect(parse(response)).toEqual({ refreshToken: 'refresh-e2eSes' });
  expect(steps()).toEqual([
    'POST /test/v1/auth/login',
    'GET /v1/me',
    'POST /v1/me/consents',
    'PUT /v1/me/profile',
    'POST /test/v1/billing/ad-free',
  ]);
  for (const { headers } of calls.slice(1, 4)) {
    expect(headers.get('Authorization')).toBe('Bearer access-e2eSes');
    expect(headers.has('X-Test-Login-Secret')).toBe(false);
  }
  expect(calls[2]?.body).toEqual({ documents: DOCUMENTS });
  expect(calls[3]?.body).toMatchObject({
    honorific: '별님',
    currentTimezone: 'Asia/Seoul',
    birth: { date: { year: 1990, month: 5, day: 15 }, time: { status: 'known', value: '10:30' } },
    notification: { status: 'not_asked' },
  });
  expect(calls[4]?.headers.get('X-Test-Login-Secret')).toBe(SECRET);
  expect(calls[4]?.body).toEqual({ accountId: ACCOUNT_ID, days: 30 });
});

test('동의가 필요 없고 프로필과 광고 제거를 원하지 않으면 로그인만 합니다', async () => {
  const { relay, steps } = createRelay(
    failAt('POST /test/v1/auth/login', 200, loginBody('e2eMin', false)),
  );

  const response = await relay.handle('POST', '/session', { label: 'e2eMin' });

  expect(parse(response)).toEqual({ refreshToken: 'refresh-e2eMin' });
  expect(steps()).toEqual(['POST /test/v1/auth/login']);
});

test('동의할 문서가 비면 동의 요청 없이 이어 가고, 칸이 없으면 502입니다', async () => {
  const empty = createRelay(failAt('GET /v1/me', 200, { ...ME, requiredConsents: [] }));
  const missing = createRelay(failAt('GET /v1/me', 200, { accountId: 'a' }));

  const body = { label: 'e2eNone', profile: true };
  expect((await empty.relay.handle('POST', '/session', body)).status).toBe(200);
  expect(empty.steps()).toEqual(['POST /test/v1/auth/login', 'GET /v1/me', 'PUT /v1/me/profile']);
  expect((await missing.relay.handle('POST', '/session', body)).status).toBe(502);
  expect(missing.steps()).toEqual(['POST /test/v1/auth/login', 'GET /v1/me']);
});

test('server가 거절하면 상태, 본문, 형식을 그대로 돌려줍니다', async () => {
  const problem = '{"code":"birth.invalid","title":"생년월일이 올바르지 않습니다"}';
  const { relay } = createRelay(({ step }) =>
    step === 'PUT /v1/me/profile'
      ? new Response(problem, {
          status: 422,
          headers: { 'Content-Type': 'application/problem+json' },
        })
      : undefined,
  );

  expect(await relay.handle('POST', '/session', { label: 'e2eErr', profile: true })).toEqual({
    status: 422,
    body: problem,
    contentType: 'application/problem+json',
  });
});

describe('cleanup', () => {
  test('기억한 label마다 로그인한 뒤 계정을 지우고, 실패한 label만 남깁니다', async () => {
    const { relay, calls, steps } = createRelay(({ step, headers }) =>
      step === 'DELETE /v1/me' && headers.get('Authorization') === 'Bearer access-e2eFail'
        ? jsonResponse({ code: 'internal' }, 500)
        : undefined,
    );
    await relay.handle('POST', '/login', { label: 'e2eFail' });
    await relay.handle('POST', '/login', { label: 'e2eOne' });
    calls.length = 0;

    expect(parse(await relay.handle('POST', '/cleanup'))).toEqual({
      deleted: 1,
      failed: ['e2eFail'],
    });
    expect(steps()).toEqual([
      'POST /test/v1/auth/login',
      'DELETE /v1/me',
      'POST /test/v1/auth/login',
      'DELETE /v1/me',
    ]);
    expect(relay.labels).toEqual(['e2eFail']);
  });

  test('겹쳐 와도 label마다 한 번만 지웁니다', async () => {
    const { relay, calls, steps } = createRelay();
    await relay.handle('POST', '/login', { label: 'e2eTwice' });
    calls.length = 0;

    const results = await Promise.all([
      relay.handle('POST', '/cleanup'),
      relay.handle('POST', '/cleanup'),
    ]);

    expect(results.map(parse)).toEqual([
      { deleted: 1, failed: [] },
      { deleted: 0, failed: [] },
    ]);
    expect(steps()).toEqual(['POST /test/v1/auth/login', 'DELETE /v1/me']);
  });

  test('한 label의 응답 모양이 달라도 남은 label을 지웁니다', async () => {
    const { relay } = createRelay(({ body }) =>
      (body as { label: string } | undefined)?.label === 'e2eOdd'
        ? jsonResponse({ tokens: {} })
        : undefined,
    );
    expect((await relay.handle('POST', '/session', { label: 'e2eOdd' })).status).toBe(502);
    await relay.handle('POST', '/login', { label: 'e2eGood' });

    expect(parse(await relay.handle('POST', '/cleanup'))).toEqual({
      deleted: 1,
      failed: ['e2eOdd'],
    });
  });
});

test('staging이 답하지 않으면 502이고 정리할 label로 남깁니다', async () => {
  const { relay } = createRelay(() => new Promise<Response>(() => undefined), 20);

  const login = await relay.handle('POST', '/login', { label: 'e2eSlow' });

  expect(login).toMatchObject({ status: 502, body: '{"error":"staging timeout"}' });
  expect(parse(await relay.handle('POST', '/cleanup'))).toEqual({
    deleted: 0,
    failed: ['e2eSlow'],
  });
  expect(STAGING_REQUEST_TIMEOUT_MS).toBe(20_000);
});

test('staging에 닿지 못하면 502이고 예외 내용을 싣지 않습니다', async () => {
  const { relay } = createRelay(() => Promise.reject(new Error(`연결 실패 ${SECRET}`)));

  const response = await relay.handle('POST', '/login', { label: 'e2eNet' });

  expect(response).toMatchObject({ status: 502, body: '{"error":"staging unreachable"}' });
  expect(relay.labels).toEqual(['e2eNet']);
});

test('ready는 200이고 모르는 경로는 404입니다', async () => {
  const { relay, calls } = createRelay();

  expect(parse(await relay.handle('GET', '/ready'))).toEqual({ ok: true });
  expect((await relay.handle('GET', '/login')).status).toBe(404);
  expect(calls).toEqual([]);
});

describe('로그', () => {
  const LEAKS = [SECRET, 'access-', 'refresh-', 'e2eLog', '.down', ACCOUNT_ID, '별님'];

  test('경로와 상태만 남깁니다', async () => {
    const { relay, lines } = createRelay();

    await relay.handle('GET', '/ready');
    await relay.handle('POST', '/login', { label: 'e2eLog' });
    await relay.handle('POST', '/session', { label: 'e2eLog', profile: true, adFreeDays: 3 });
    await relay.handle('POST', '/cleanup');

    expect(lines).toEqual([
      'GET /ready → 200',
      'POST /login → 200',
      'POST /session → 200',
      'POST /cleanup → 200',
    ]);
    for (const leak of LEAKS) expect(lines.join('\n')).not.toContain(leak);
  });

  test.each([
    ['POST /test/v1/auth/login', 503],
    ['GET /v1/me', 500],
    ['POST /v1/me/consents', 409],
    ['PUT /v1/me/profile', 422],
    ['POST /test/v1/billing/ad-free', 404],
  ])('session은 실패한 단계도 남깁니다: %s', async (step, status) => {
    const { relay, lines } = createRelay(failAt(step, status, { code: 'x.down' }));

    await relay.handle('POST', '/session', { label: 'e2eLog', profile: true, adFreeDays: 3 });

    expect(lines).toEqual([`POST /session → ${String(status)} (${step})`]);
    for (const leak of LEAKS) expect(lines.join('\n')).not.toContain(leak);
  });

  test('session이 도중에 닿지 못해도 단계를 남깁니다', async () => {
    const { relay, lines } = createRelay(({ step }) =>
      step === 'GET /v1/me' ? Promise.reject(new Error('socket detail')) : undefined,
    );

    await relay.handle('POST', '/session', { label: 'e2eLog' });

    expect(lines).toEqual(['POST /session → 502 (GET /v1/me)']);
  });
});
