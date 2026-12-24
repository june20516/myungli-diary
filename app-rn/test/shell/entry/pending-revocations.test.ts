import { FakeCrashReporter } from '../../support/fake-crash-reporter';
import {
  createRecordingServer,
  jsonResponse,
  pathOfRequest,
  problemResponse,
  tokenPair,
} from '../../support/fake-server';

import { OfflineError, ProblemError, TimeoutError, UnexpectedError } from '@/core/api/app-error';
import { createAppApi } from '@/core/api/client';
import { TokenStore } from '@/core/api/token-store';
import { createMemorySecureStore } from '@/core/storage/memory-secure-store';
import { SECURE_KEYS } from '@/core/storage/secure-store';
import { createPendingRevocations, MAX_PENDING } from '@/shell/entry/pending-revocations';

const statusError = (status: number) =>
  new ProblemError({ status, code: 'x', fieldErrors: [], traceId: '' });

function setUp(
  answer: (path: string) => Response = (path) =>
    path.endsWith('/refresh')
      ? jsonResponse(tokenPair('access-2', 'refresh-2'))
      : new Response(null, { status: 204 }),
) {
  const server = createRecordingServer((request) => answer(pathOfRequest(request)));
  const secureStore = createMemorySecureStore();
  const reporter = new FakeCrashReporter();
  const { apiWithoutSession } = createAppApi({
    baseUrl: 'http://localhost',
    tokens: new TokenStore(createMemorySecureStore()),
    appCheckToken: () => Promise.resolve(null),
    language: () => 'ko',
    send: server.send,
  });
  return {
    ...{ server, secureStore, reporter },
    pending: createPendingRevocations({ secureStore, apiWithoutSession, reporter }),
    left: async (): Promise<unknown> =>
      JSON.parse((await secureStore.read(SECURE_KEYS.pendingRevocations)) ?? '[]'),
  };
}

describe('남기기', () => {
  test('다시 해 볼 만한 실패만 남깁니다', async () => {
    const { pending, left } = setUp();
    const kept = [
      new OfflineError(),
      new TimeoutError(),
      statusError(500),
      new UnexpectedError(null, 503),
    ];
    const dropped = [statusError(401), statusError(501), new UnexpectedError(null), new Error('x')];
    for (const [index, reason] of kept.entries()) {
      await pending.keepIfRetryable(`kept-${String(index)}`, reason);
    }
    for (const reason of dropped) await pending.keepIfRetryable('dropped', reason);
    expect(await left()).toEqual(['kept-0', 'kept-1', 'kept-2', 'kept-3']);
  });

  test('같은 토큰은 한 번만, 최대 수를 넘으면 오래된 것부터 버립니다', async () => {
    const { pending, left } = setUp();
    await pending.keepIfRetryable('r0', new OfflineError());
    for (let index = 0; index <= MAX_PENDING; index += 1) {
      await pending.keepIfRetryable(`r${String(index)}`, new OfflineError());
    }
    expect(await left()).toEqual(['r1', 'r2', 'r3', 'r4', 'r5']);
  });
});

describe('끝내기', () => {
  test('그 토큰으로 받은 새 토큰 쌍으로 로그아웃하고 비웁니다', async () => {
    const { pending, server, left } = setUp();
    await pending.keepIfRetryable('r1', new OfflineError());
    await Promise.all([pending.revokeAll(), pending.revokeAll()]);
    expect(server.requests.map(pathOfRequest)).toEqual(['/v1/auth/refresh', '/v1/auth/logout']);
    const [refresh, logout] = server.requests;
    expect(await refresh?.json()).toEqual({ refreshToken: 'r1' });
    expect(await logout?.json()).toEqual({ refreshToken: 'refresh-2' });
    expect(logout?.headers.get('Authorization')).toBe('Bearer access-2');
    expect(await left()).toEqual([]);
  });

  test('이미 쓸 수 없는 세션이면 버립니다', async () => {
    const { pending, left } = setUp(() => problemResponse(401, 'auth.refresh_invalid'));
    await pending.keepIfRetryable('r1', new OfflineError());
    await pending.revokeAll();
    expect(await left()).toEqual([]);
  });

  test('새 토큰을 받지 못했으면 그 토큰을, 받은 뒤 로그아웃하지 못했으면 새 토큰을 남깁니다', async () => {
    const offline = () => {
      throw new OfflineError();
    };
    const beforeRefresh = setUp(offline);
    await beforeRefresh.pending.keepIfRetryable('r1', new OfflineError());
    await beforeRefresh.pending.revokeAll();
    expect(await beforeRefresh.left()).toEqual(['r1']);

    const afterRefresh = setUp((path) =>
      path.endsWith('/refresh') ? jsonResponse(tokenPair('access-2', 'refresh-2')) : offline(),
    );
    await afterRefresh.pending.keepIfRetryable('r1', new OfflineError());
    await afterRefresh.pending.revokeAll();
    expect(await afterRefresh.left()).toEqual(['refresh-2']);
  });

  test('남은 것이 없으면 요청하지 않습니다', async () => {
    const { pending, server } = setUp();
    await pending.revokeAll();
    expect(server.requests).toHaveLength(0);
  });

  test('저장한 값을 읽지 못해도 던지지 않고 보고합니다', async () => {
    const { pending, secureStore, reporter } = setUp();
    await secureStore.write(SECURE_KEYS.pendingRevocations, '깨진 값');
    await pending.revokeAll();
    expect(reporter.errors).toHaveLength(1);
  });
});
