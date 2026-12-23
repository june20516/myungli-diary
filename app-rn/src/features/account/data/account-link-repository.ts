import { type ApiClient, dataOf } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';
import { isKnown } from '@/core/api/open-enum';
import { type SocialProvider, socialProviders } from '@/design/components/action/social-providers';
import type { ProviderProof } from '@/features/auth/model/provider-proof';

type Schemas = components['schemas'];

export type AccountLinkRepository = ReturnType<typeof createAccountLinkRepository>;

/** 로그인 수단 연결과 계정 합치기(A84). 합치기 토큰과 증명은 기록하지 않습니다(D64). */
export function createAccountLinkRepository(api: ApiClient) {
  /** 붙인 순서의 제공자. 모르는 제공자는 뺍니다. */
  const providersOf = ({ items }: Schemas['IdentityList']): SocialProvider[] =>
    items.flatMap(({ provider }) => (isKnown(socialProviders, provider) ? [provider] : []));

  return {
    methods: async (): Promise<SocialProvider[]> =>
      providersOf(await dataOf(api.GET('/v1/me/identities'))),

    /** 붙인 뒤의 목록을 줍니다. 다른 계정에 붙어 있으면 409 `auth.identity_in_use`입니다. */
    link: async ({ provider, ...body }: ProviderProof): Promise<SocialProvider[]> =>
      providersOf(
        await dataOf(
          api.POST('/v1/me/identities/{provider}', { params: { path: { provider } }, body }),
        ),
      ),

    async unlink(provider: SocialProvider): Promise<void> {
      await api.DELETE('/v1/me/identities/{provider}', { params: { path: { provider } } });
    },

    /** `proof`로 로그인하는 계정과 합칠 때의 요약과 합치기 토큰을 받습니다. */
    preview: (proof: ProviderProof): Promise<Schemas['MergePreview']> =>
      dataOf(api.POST('/v1/me/merge/preview', { body: proof })),

    /** 합친 뒤의 내 정보를 줍니다. 같은 요청을 다시 보낼 때는 같은 `idempotencyKey`를 씁니다. */
    merge: (request: Schemas['MergeRequest'], idempotencyKey: string): Promise<Schemas['Me']> =>
      dataOf(
        api.POST('/v1/me/merge', {
          params: { header: { 'Idempotency-Key': idempotencyKey } },
          body: request,
        }),
      ),
  };
}
