import type { ProviderProof } from '../model/provider-proof';

import { type ApiClient, dataOf } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';

type Schemas = components['schemas'];

export type AuthRepository = ReturnType<typeof createAuthRepository>;

/** 소셜 로그인과 약관 동의(D50, D55). */
export const createAuthRepository = ({
  api,
  apiWithoutRecovery,
}: {
  api: ApiClient;
  apiWithoutRecovery: ApiClient;
}) => ({
  /** 교환 코드는 한 번만 쓸 수 있어, 실패하면 같은 증명을 다시 보내지 않고 처음부터 다시 로그인합니다. */
  login({ provider, ...body }: ProviderProof): Promise<Schemas['LoginResponse']> {
    if ('exchangeCode' in body) return dataOf(api.POST('/v1/auth/apple/web', { body }));
    if ('authorizationCode' in body) return dataOf(api.POST('/v1/auth/apple', { body }));
    if (provider === 'kakao') return dataOf(api.POST('/v1/auth/kakao', { body }));
    if (provider === 'line') return dataOf(api.POST('/v1/auth/line', { body }));
    return dataOf(api.POST('/v1/auth/google', { body }));
  },

  /** 설정의 로그아웃. access token이 만료됐으면 새로 받아 세션을 끝냅니다. */
  async logout(refreshToken: string): Promise<void> {
    await api.POST('/v1/auth/logout', { body: { refreshToken } });
  },

  /** 새로 로그인하기 전에 앞 세션을 끝냅니다. 실패해도 로컬 세션은 건드리지 않습니다. */
  async revoke(refreshToken: string): Promise<void> {
    await apiWithoutRecovery.POST('/v1/auth/logout', { body: { refreshToken } });
  },

  /** 로그인한 계정의 동의, 프로필, 이용권 상태. */
  me: (): Promise<Schemas['Me']> => dataOf(api.GET('/v1/me')),

  /** `Me.requiredConsents`의 문서와 버전에 동의합니다. 그사이 버전이 바뀌었으면 422 `consent.version_mismatch`입니다. */
  async agree(documents: Schemas['ConsentDocument'][]): Promise<void> {
    await api.POST('/v1/me/consents', { body: { documents } });
  },
});
