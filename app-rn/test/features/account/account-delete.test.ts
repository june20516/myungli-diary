import { createAccountData } from '../../support/account-data';
import { pathOfRequest, problemResponse } from '../../support/fake-server';
import { signedInTokens } from '../../support/signed-in-tokens';

import { ProblemError } from '@/core/api/app-error';
import { createAccountDelete } from '@/features/account/application/account-delete';

async function setUp(answer: () => Response) {
  const { api, server } = createAccountData(answer);
  const tokens = signedInTokens();
  expect(await tokens.hasSession()).toBe(true);
  const events: string[] = [];
  tokens.subscribe((event) => events.push(event));
  return { server, tokens, events, deleteAccount: createAccountDelete({ api, tokens }) };
}

test('지우면 server에는 로그아웃을 보내지 않고 이 기기에서만 로그아웃합니다', async () => {
  const { server, tokens, events, deleteAccount } = await setUp(
    () => new Response(null, { status: 204 }),
  );
  await deleteAccount();
  expect(server.requests.map((request) => [request.method, pathOfRequest(request)])).toEqual([
    ['DELETE', '/v1/me'],
  ]);
  expect(events).toEqual(['signedOut']);
  expect(await tokens.hasSession()).toBe(false);
});

test('401이면 이미 지워진 계정으로 보고 로그아웃합니다', async () => {
  const { events, deleteAccount } = await setUp(() => problemResponse(401, 'auth.unauthorized'));
  await deleteAccount();
  expect(events).toEqual(['signedOut']);
});

test('401을 받기 전에 이미 로그아웃됐으면 다시 알리지 않습니다', async () => {
  const { tokens, events, deleteAccount } = await setUp(() =>
    problemResponse(401, 'auth.unauthorized'),
  );
  await tokens.signOut();
  await deleteAccount();
  expect(events).toEqual(['signedOut']);
});

test('그 밖의 실패는 던지고 로그인한 그대로입니다', async () => {
  const { tokens, events, deleteAccount } = await setUp(() => problemResponse(503, 'unavailable'));
  await expect(deleteAccount()).rejects.toBeInstanceOf(ProblemError);
  expect(events).toEqual([]);
  expect(await tokens.hasSession()).toBe(true);
});
