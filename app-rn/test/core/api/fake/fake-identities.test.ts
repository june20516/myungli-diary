import { createFakeApi, scenarioOf } from '../../../support/fixture-files';

type Provider = 'kakao' | 'line' | 'google' | 'apple';
const CREDENTIAL = { idToken: 't', nonce: 'raw-nonce-0123456789' };

function openAccount(scenarioId: string) {
  const { api } = createFakeApi(scenarioOf(scenarioId));
  return {
    providers: async () =>
      (await api.GET('/v1/me/identities')).data?.items.map(({ provider }) => provider),
    link: async (provider: Provider) =>
      (
        await api.POST('/v1/me/identities/{provider}', {
          params: { path: { provider } },
          body: CREDENTIAL,
        })
      ).response.status,
    unlink: async (provider: Provider) =>
      (await api.DELETE('/v1/me/identities/{provider}', { params: { path: { provider } } }))
        .response.status,
    preview: async (provider: Provider) =>
      (await api.POST('/v1/me/merge/preview', { body: { provider, ...CREDENTIAL } })).data,
    merge: async () =>
      (
        await api.POST('/v1/me/merge', {
          params: { header: { 'Idempotency-Key': 'key' } },
          body: { mergeToken: 'token', profile: 'current' },
        })
      ).data,
  };
}

let account: ReturnType<typeof openAccount>;
beforeEach(() => {
  account = openAccount('member');
});

describe('연결 목록', () => {
  test('처음에는 카카오 하나이고, 다른 계정의 Google은 붙지 않습니다', async () => {
    await expect(account.link('google')).rejects.toMatchObject({
      status: 409,
      code: 'auth.identity_in_use',
    });
    expect(await account.providers()).toEqual(['kakao']);
  });

  test('붙이면 201, 이미 붙어 있으면 200입니다', async () => {
    expect([await account.link('line'), await account.link('line')]).toEqual([201, 200]);
    expect(await account.providers()).toEqual(['kakao', 'line']);
  });

  test('마지막 하나와 없는 것은 뗄 수 없습니다', async () => {
    await account.link('apple');
    expect(await account.unlink('kakao')).toBe(204);
    expect(await account.providers()).toEqual(['apple']);
    await expect(account.unlink('apple')).rejects.toMatchObject({ code: 'auth.last_identity' });
    await expect(account.unlink('line')).rejects.toMatchObject({
      status: 404,
      code: 'auth.identity_not_found',
    });
  });
});

describe('합치기', () => {
  test('이 계정에 연결된 로그인 수단과는 합칠 수 없습니다', async () => {
    const sameAccount = { status: 422, code: 'merge.same_account' };
    await expect(account.preview('kakao')).rejects.toMatchObject(sameAccount);
    await account.link('line');
    await expect(account.preview('line')).rejects.toMatchObject(sameAccount);
  });

  test('Apple은 합칠 계정이 없습니다', async () => {
    await expect(account.preview('apple')).rejects.toMatchObject({ code: 'merge.no_account' });
  });

  test.each(['line', 'google'] as const)('%s은 요약을 받습니다', async (provider) => {
    expect(await account.preview(provider)).toMatchObject({
      mergeToken: expect.any(String) as string,
      summary: {
        diaries: 2,
        schedules: 0,
        overlapDays: 1,
        addedDays: { adFree: 12 },
        current: { honorific: '하늘' },
        other: { honorific: '다른 계정' },
      },
    });
  });

  test('합치기의 답은 시나리오 파일입니다', async () => {
    expect(await account.merge()).toMatchObject({ hasProfile: true });
    await expect(openAccount('merge-token-invalid').merge()).rejects.toMatchObject({
      code: 'merge.token_invalid',
    });
    const inProgress = openAccount('merge-in-progress');
    await expect(inProgress.merge()).rejects.toMatchObject({ code: 'idempotency.in_progress' });
    expect(await inProgress.merge()).toMatchObject({ hasProfile: true });
  });
});
