import { createAccountData } from '../../support/account-data';
import { jsonResponse, pathOfRequest, problemResponse } from '../../support/fake-server';
import { createFakeApi, scenarioOf } from '../../support/fixture-files';

import { createAccountLinkRepository } from '@/features/account/data/account-link-repository';
import { createAuthRepository } from '@/features/auth/data/auth-repository';
import type { ProviderProof } from '@/features/auth/model/provider-proof';
import { createInquiryRepository } from '@/features/contact/data/inquiry-repository';

const nonce = 'raw-nonce-0123456789';
const idToken = 'id-token';
const kakao: ProviderProof = { provider: 'kakao', idToken, nonce };
const line: ProviderProof = { provider: 'line', idToken, nonce };
const google: ProviderProof = { provider: 'google', idToken, nonce };
const appleNative: ProviderProof = {
  provider: 'apple',
  idToken,
  authorizationCode: 'auth-code',
  nonce,
};
const appleWeb: ProviderProof = { provider: 'apple', exchangeCode: 'exchange-code', nonce };

/** 요청을 하나 보내고 그 경로와 본문을 돌려줍니다. */
async function sentBy(
  send: (api: ReturnType<typeof createAccountData>['api']) => Promise<unknown>,
) {
  const { api, server } = createAccountData(() => jsonResponse({ items: [] }));
  await send(api);
  const [request, ...others] = server.requests;
  if (!request || others.length > 0) throw new Error('요청은 하나여야 합니다');
  const body: unknown = request.body ? await request.json() : null;
  return { method: request.method, path: pathOfRequest(request), body, headers: request.headers };
}

test.each([
  ['/v1/auth/kakao', kakao, { idToken, nonce }],
  ['/v1/auth/line', line, { idToken, nonce }],
  ['/v1/auth/google', google, { idToken, nonce }],
  ['/v1/auth/apple', appleNative, { idToken, authorizationCode: 'auth-code', nonce }],
  ['/v1/auth/apple/web', appleWeb, { exchangeCode: 'exchange-code', nonce }],
])('로그인은 증명에 맞는 곳에 보냅니다: %s', async (path, proof, body) => {
  expect(
    await sentBy((api) => createAuthRepository({ api, apiWithoutRecovery: api }).login(proof)),
  ).toMatchObject({
    method: 'POST',
    path,
    body,
  });
});

test('약관 동의는 문서와 버전을 보냅니다', async () => {
  const documents = [{ document: 'terms' as const, version: '1' }];
  const sent = await sentBy((api) =>
    createAuthRepository({ api, apiWithoutRecovery: api }).agree(documents),
  );
  expect(sent).toMatchObject({ path: '/v1/me/consents', body: { documents } });
});

test('문의는 Idempotency-Key와 함께 보냅니다', async () => {
  const input = {
    message: '문의',
    replyEmail: 'a@example.test',
    appVersion: '2.0.0+1',
    os: 'iOS 26.5',
    deviceModel: 'iPhone17,1',
  };
  const sent = await sentBy((api) => createInquiryRepository(api).send(input, 'key-1'));
  expect(sent.body).toEqual(input);
  expect(sent.headers.get('Idempotency-Key')).toBe('key-1');
});

describe('로그인 수단', () => {
  test.each([
    [kakao, { idToken, nonce }],
    [appleNative, { idToken, authorizationCode: 'auth-code', nonce }],
    [appleWeb, { exchangeCode: 'exchange-code', nonce }],
  ])('붙일 때는 증명만 보내고, 합칠 계정을 볼 때는 제공자도 보냅니다', async (proof, body) => {
    const { provider } = proof;
    expect(await sentBy((api) => createAccountLinkRepository(api).link(proof))).toMatchObject({
      method: 'POST',
      path: `/v1/me/identities/${provider}`,
      body,
    });
    const preview = await sentBy((api) => createAccountLinkRepository(api).preview(proof));
    expect(preview.body).toEqual({ provider, ...body });
  });

  test('붙이고 떼면 목록이 바뀝니다', async () => {
    const methods = createAccountLinkRepository(createFakeApi(scenarioOf('member')).api);
    expect(await methods.methods()).toEqual(['kakao']);
    expect(await methods.link(line)).toEqual(['kakao', 'line']);
    await methods.unlink('kakao');
    expect(await methods.methods()).toEqual(['line']);
  });

  test('모르는 제공자는 뺍니다', async () => {
    const items = ['kakao', 'naver', 'line'].map((provider) => ({
      provider,
      linkedAt: '2026-10-13T00:00:00Z',
    }));
    const { api } = createAccountData(() => jsonResponse({ items }));
    expect(await createAccountLinkRepository(api).methods()).toEqual(['kakao', 'line']);
  });

  test('실패는 server의 code 그대로입니다', async () => {
    const { api } = createAccountData(() => problemResponse(409, 'auth.identity_in_use'));
    await expect(createAccountLinkRepository(api).link(google)).rejects.toMatchObject({
      code: 'auth.identity_in_use',
    });
  });
});

describe('계정 합치기', () => {
  test('요약과 합치기 토큰을 받습니다', async () => {
    const { api } = createFakeApi(scenarioOf('member'));
    const preview = await createAccountLinkRepository(api).preview(line);
    expect(preview.mergeToken).toBeTruthy();
    expect(preview.summary.diaries).toBe(2);
  });

  test('토큰과 고른 프로필을 Idempotency-Key와 함께 보냅니다', async () => {
    const request = { mergeToken: 'merge-token-1', profile: 'other' } as const;
    const sent = await sentBy((api) => createAccountLinkRepository(api).merge(request, 'key-1'));
    expect(sent).toMatchObject({ path: '/v1/me/merge', body: request });
    expect(sent.headers.get('Idempotency-Key')).toBe('key-1');
  });
});
