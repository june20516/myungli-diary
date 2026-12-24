import { queryOptions } from '@tanstack/react-query';
import { createStore } from 'zustand/vanilla';

import type { PurchaseRepository } from '../data/purchase-repository';

import {
  type CrashReporter,
  guardUnexpected,
  reportUnlessAppError,
} from '@/core/platform/crash-reporter';
import type { PurchaseOutcome, Purchases, StoreProduct } from '@/core/platform/purchases';
import { haptics } from '@/design/interaction/haptics';

export type PurchaseServices = ReturnType<typeof createPurchaseServices>;

/** 광고 제거권을 사고, 구매 내역을 맞춰 받습니다(A75, A76). */
export function createPurchaseServices(options: {
  purchases: Purchases;
  repository: PurchaseRepository;
  adFreeProductIds: ReadonlySet<string>;
  /** 광고 제거 기간이 든 내 정보를 다시 받습니다. */
  reloadMe: () => Promise<void>;
  reporter: CrashReporter;
}) {
  const { purchases, repository, adFreeProductIds, reloadMe, reporter } = options;
  const isBuying = createStore<boolean>(() => false);
  let current: Promise<PurchaseOutcome> | null = null;

  /** 실패해도 이어 갑니다. 예상 밖 오류만 보고합니다(D64). */
  async function succeeds(action: () => Promise<void>): Promise<boolean> {
    try {
      await action();
      return true;
    } catch (error) {
      reportUnlessAppError(reporter, error);
      return false;
    }
  }

  async function buyOnce(productId: string): Promise<PurchaseOutcome> {
    const outcome = await guardUnexpected(reporter, () => purchases.buy(productId));
    if (outcome === 'bought') {
      haptics.light();
      // 결제 알림이 server에 늦게 닿을 수 있어 장부를 바로 맞춥니다. 실패해도 산 것은 산 것입니다.
      await succeeds(() => repository.reconcile());
      await reloadMe();
    }
    return outcome;
  }

  async function storeProductsOrNone(): Promise<StoreProduct[]> {
    let products: StoreProduct[] = [];
    await succeeds(async () => {
      products = await purchases.products();
    });
    return products;
  }

  return {
    /** 살 수 있는 광고 제거권. 스토어에 상품이 없으면 오류가 아니라 null입니다(A126). */
    adFreeProduct: queryOptions({
      queryKey: ['ad-free-product'],
      queryFn: async () => {
        const products = await purchases.products();
        return products.find(({ id }) => adFreeProductIds.has(id)) ?? products[0] ?? null;
      },
    }),

    isBuying,

    /** 삽니다. 사는 중이면 새로 사지 않고 그 결과를 함께 기다립니다. 화면을 떠나도 끝까지 합니다. */
    buy: (productId: string): Promise<PurchaseOutcome> => {
      if (current) return current;
      isBuying.setState(true, true);
      current = buyOnce(productId).finally(() => {
        current = null;
        isBuying.setState(false, true);
      });
      return current;
    },

    /** 스토어와 server의 장부를 차례로 맞춘 뒤의 구매 내역. 맞추지 못해도 내역은 받습니다. */
    history: queryOptions({
      queryKey: ['purchase-history'],
      queryFn: async () => {
        await succeeds(purchases.sync);
        if (await succeeds(() => repository.reconcile())) await reloadMe();
        const list = await repository.list();
        // 이름이 id에서 스토어의 이름으로 깜빡 바뀌지 않게 함께 기다립니다.
        const needsNames = list.some(({ productId }) => !adFreeProductIds.has(productId));
        const storeProducts = needsNames ? await storeProductsOrNone() : [];
        return { list, products: { adFreeProductIds, storeProducts } };
      },
    }),
  };
}
