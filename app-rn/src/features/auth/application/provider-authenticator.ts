import { exchangeCodeOf } from '../model/apple-web-return';
import type { ProviderProof } from '../model/provider-proof';
import type { SocialSdks } from '../model/social-sdks';

import { hashNonce, randomNonce } from '@/core/platform/nonce';
import type { SocialProvider } from '@/design/components/action/social-providers';

/** 제공자에게 인증받아 server에 보낼 증명을 만듭니다. */
export type Authenticate = (provider: SocialProvider) => Promise<ProviderProof>;

/**
 * 제공자 인증. 로그인, 계정 붙이기와 합치기가 함께 씁니다(A84).
 *
 * 부를 때마다 새 nonce를 만들어 제공자에게는 해시를, server에는 원문을 보냅니다. 사용자가 닫으면
 * `SocialSignInCancelled`, Android의 Apple 웹 로그인이 실패로 돌아오면 `AppleWebFailed`를 던집니다.
 */
export function createProviderAuthenticator(
  sdks: SocialSdks,
  platform: 'ios' | 'android',
): Authenticate {
  async function appleNative(nonce: string, hash: string): Promise<ProviderProof> {
    const { idToken, authorizationCode } = await sdks.appleNative(hash);
    return {
      provider: 'apple',
      idToken: required(idToken, 'id_token'),
      authorizationCode: required(authorizationCode, 'authorization code'),
      nonce,
    };
  }

  async function appleWeb(nonce: string, hash: string): Promise<ProviderProof> {
    const state = randomNonce();
    const returned = await sdks.openAppleWeb({ nonce: hash, state });
    return { provider: 'apple', exchangeCode: exchangeCodeOf(returned, state), nonce };
  }

  return async (provider) => {
    const nonce = randomNonce();
    const hash = await hashNonce(nonce);
    if (provider === 'apple') {
      return platform === 'ios' ? appleNative(nonce, hash) : appleWeb(nonce, hash);
    }
    return { provider, idToken: required(await sdks[provider](hash), 'id_token'), nonce };
  };
}

/** 제공자 콘솔의 OpenID Connect 설정이 꺼지면 값이 빠집니다. */
function required(value: string | null, name: string): string {
  if (value === null) throw new Error(`제공자 응답에 ${name}이 없습니다`);
  return value;
}
