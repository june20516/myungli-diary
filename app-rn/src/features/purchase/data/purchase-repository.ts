import { type ApiClient, dataOf } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';

export type PurchaseRepository = ReturnType<typeof createPurchaseRepository>;

/** 구매 내역. 장부와 권한은 server만 계산합니다(D60). 기기에 저장하지 않습니다. */
export const createPurchaseRepository = (api: ApiClient) => ({
  /** 최근 구매가 먼저인 server 순서 그대로입니다. */
  async list(): Promise<components['schemas']['Purchase'][]> {
    const { items } = await dataOf(api.GET('/v1/me/purchases'));
    return items;
  },

  /** server가 RevenueCat의 구매로 장부와 광고 제거권을 다시 맞추게 합니다. */
  async reconcile(): Promise<void> {
    await dataOf(api.POST('/v1/billing/restore'));
  },
});
