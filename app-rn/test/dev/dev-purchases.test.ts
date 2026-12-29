import { OfflineError, UnexpectedError } from '@/core/api/app-error';
import { createDevPurchases, devProducts, devProductsOf } from '@/dev/dev-purchases';
import { FAKE_AD_FREE_PRODUCT_ID } from '@/features/purchase/model/purchase-labels';

test('대역 스토어에는 광고 제거권 하나가 있고 바로 삽니다', async () => {
  const purchases = createDevPurchases();
  await expect(purchases.products()).resolves.toEqual([
    { id: FAKE_AD_FREE_PRODUCT_ID, title: '광고 제거 1개월', priceLabel: '가격' },
  ]);
  await expect(purchases.buy(FAKE_AD_FREE_PRODUCT_ID)).resolves.toBe('bought');
  await expect(purchases.logIn('a')).resolves.toBeUndefined();
  await expect(purchases.logOut()).resolves.toBeUndefined();
  await expect(purchases.sync()).resolves.toBeUndefined();
});

test('시험이 정한 답으로 바꿀 수 있습니다', async () => {
  const purchases = createDevPurchases({ buy: () => Promise.resolve('cancelled') });
  await expect(purchases.buy('p')).resolves.toBe('cancelled');
});

test('시나리오 링크의 products가 상품을 받는 결과를 고릅니다', async () => {
  await expect(devProducts.none()).resolves.toEqual([]);
  await expect(devProducts.fail()).rejects.toBeInstanceOf(UnexpectedError);
  await expect(devProducts.cut()).rejects.toBeInstanceOf(OfflineError);
  expect(devProductsOf('none')).toBe(devProducts.none);
  expect(devProductsOf(undefined)).toBeUndefined();
});
