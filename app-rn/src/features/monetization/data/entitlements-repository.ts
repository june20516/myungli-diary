import { type ApiClient, dataOf } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';

export type EntitlementsRepository = ReturnType<typeof createEntitlementsRepository>;

/** 광고 제거권과 근거 열람 권한. server만 주는 값이라(D60) 저장하지 않고 매번 묻습니다. */
export const createEntitlementsRepository = (api: ApiClient) => ({
  fetch: (): Promise<components['schemas']['Entitlements']> =>
    dataOf(api.GET('/v1/me/entitlements')),
});
