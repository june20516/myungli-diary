import { hashNonce } from '@/core/platform/nonce';
import { appleReturnUrl, createDevSocialSdks, DEV_EXCHANGE_CODE } from '@/dev/dev-social-sdks';
import { createProviderAuthenticator } from '@/features/auth/application/provider-authenticator';
import { AppleWebFailed, exchangeCodeOf } from '@/features/auth/model/apple-web-return';
import { type SocialSdks, SocialSignInCancelled } from '@/features/auth/model/social-sdks';

const open = (change: Partial<SocialSdks> = {}, platform: 'ios' | 'android' = 'android') => {
  const sdks = { ...createDevSocialSdks(), ...change };
  return { sdks, authenticate: createProviderAuthenticator(sdks, platform) };
};

test.each(['kakao', 'line', 'google'] as const)(
  '%s: 제공자에게는 해시를 보내고, 증명에는 원문 nonce를 담습니다',
  async (provider) => {
    const { sdks, authenticate } = open();
    const signIn = jest.spyOn(sdks, provider);
    const first = await authenticate(provider);
    expect(first).toEqual({
      provider,
      idToken: `fake-${provider}-id-token`,
      nonce: expect.stringMatching(/^[\w-]{32}$/) as string,
    });
    expect(signIn).toHaveBeenCalledWith(await hashNonce(first.nonce));
    expect((await authenticate(provider)).nonce).not.toBe(first.nonce);
  },
);

test('iOS의 Apple은 네이티브 창의 id_token과 authorization code입니다', async () => {
  const { sdks, authenticate } = open({}, 'ios');
  const signIn = jest.spyOn(sdks, 'appleNative');
  const openWeb = jest.spyOn(sdks, 'openAppleWeb');
  const proof = await authenticate('apple');
  expect(proof).toMatchObject({
    idToken: 'fake-apple-id-token',
    authorizationCode: 'fake-apple-authorization-code',
  });
  expect(signIn).toHaveBeenCalledWith(await hashNonce(proof.nonce));
  expect(openWeb).not.toHaveBeenCalled();
});

test('Android의 Apple은 웹에서 받은 교환 코드입니다', async () => {
  const { sdks, authenticate } = open();
  const openWeb = jest.spyOn(sdks, 'openAppleWeb');
  const proof = await authenticate('apple');
  expect(proof).toEqual({
    provider: 'apple',
    exchangeCode: DEV_EXCHANGE_CODE,
    nonce: proof.nonce,
  });
  expect(openWeb).toHaveBeenCalledWith({
    nonce: await hashNonce(proof.nonce),
    state: expect.stringMatching(/^[\w-]{32}$/) as string,
  });
});

test('id_token이 없으면 실패입니다', async () => {
  await expect(open({ kakao: () => Promise.resolve(null) }).authenticate('kakao')).rejects.toThrow(
    'id_token',
  );
  const noToken = { idToken: null, authorizationCode: 'code' };
  await expect(
    open({ appleNative: () => Promise.resolve(noToken) }, 'ios').authenticate('apple'),
  ).rejects.toThrow('id_token');
});

test('SDK의 오류와 취소는 그대로 던집니다', async () => {
  for (const error of [new SocialSignInCancelled(), new TypeError('sdk')]) {
    await expect(open({ line: () => Promise.reject(error) }).authenticate('line')).rejects.toBe(
      error,
    );
  }
});

describe('exchangeCodeOf', () => {
  const reasonOf = (query: Record<string, string>) => {
    try {
      exchangeCodeOf(appleReturnUrl(query), 'sent');
      return null;
    } catch (error) {
      return error instanceof AppleWebFailed ? error.reason : error;
    }
  };

  test('교환 코드를 읽습니다', () => {
    const url = appleReturnUrl({ state: 'sent', exchange: DEV_EXCHANGE_CODE });
    expect(exchangeCodeOf(url, 'sent')).toBe(DEV_EXCHANGE_CODE);
  });

  test('state가 다르거나 없으면 다른 값보다 먼저 거절합니다', () => {
    expect(reasonOf({ state: 'forged', exchange: DEV_EXCHANGE_CODE })).toBe('stateMismatch');
    expect(reasonOf({ state: 'forged', error: 'server_error' })).toBe('stateMismatch');
    expect(reasonOf({ exchange: DEV_EXCHANGE_CODE })).toBe('stateMismatch');
  });

  test.each([
    ['user_cancelled_authorize', 'userCancelled'],
    ['token_invalid', 'tokenInvalid'],
    ['provider_unavailable', 'providerUnavailable'],
    ['invalid_request', 'invalidRequest'],
    ['server_error', 'serverError'],
    ['added_later', 'unknown'],
    ['toString', 'unknown'],
  ])('error %s는 %s이고, 교환 코드보다 먼저 봅니다', (error, reason) => {
    expect(reasonOf({ state: 'sent', error, exchange: DEV_EXCHANGE_CODE })).toBe(reason);
  });

  test('교환 코드가 없거나 계약 모양이 아니면 invalidRequest입니다', () => {
    expect(reasonOf({ state: 'sent' })).toBe('invalidRequest');
    expect(reasonOf({ state: 'sent', exchange: 'short' })).toBe('invalidRequest');
    expect(reasonOf({ state: 'sent', exchange: `${DEV_EXCHANGE_CODE}0` })).toBe('invalidRequest');
  });
});
