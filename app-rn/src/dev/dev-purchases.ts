import { OfflineError, UnexpectedError } from '@/core/api/app-error';
import type { Purchases, StoreProduct } from '@/core/platform/purchases';
import { FAKE_AD_FREE_PRODUCT_ID } from '@/features/purchase/model/purchase-labels';

/** 가격은 공개하지 않는 값이라 자리만 채웁니다(D74). */
const PRODUCTS: StoreProduct[] = [
  { id: FAKE_AD_FREE_PRODUCT_ID, title: '광고 제거 1개월', priceLabel: '가격' },
];

/** 스토어 대역. 결제 창 없이 바로 삽니다. */
export const createDevPurchases = (change: Partial<Purchases> = {}): Purchases => ({
  logIn: () => Promise.resolve(),
  logOut: () => Promise.resolve(),
  sync: () => Promise.resolve(),
  products: () => Promise.resolve(PRODUCTS),
  buy: () => Promise.resolve('bought'),
  ...change,
});

/** 시나리오 링크의 `products`가 고르는 상품 목록의 답. 이름은 원래 앱의 촬영 앱과 같습니다. */
export const devProducts = {
  none: () => Promise.resolve([]),
  hold: () => new Promise(() => undefined),
  fail: () => Promise.reject(new UnexpectedError(new Error('스토어 대역의 실패'))),
  cut: () => Promise.reject(new OfflineError()),
} satisfies Record<string, Purchases['products']>;

export const devProductsOf = (name: string | undefined): Purchases['products'] | undefined =>
  Object.entries(devProducts).find(([key]) => key === name)?.[1];
