import RevenueCat, { PURCHASES_ERROR_CODE } from 'react-native-purchases';

import { OfflineError, TimeoutError } from '@/core/api/app-error';
import { SdkFailure } from '@/core/platform/crash-reporter';
import {
  createRevenueCatPurchases,
  revenueCatApiKey,
  STORE_TIMEOUT_MS,
} from '@/core/platform/revenuecat-purchases';

jest.mock('react-native-purchases', () => ({
  ...jest.requireActual<object>('@revenuecat/purchases-typescript-internal'),
  __esModule: true,
  default: {
    PRODUCT_CATEGORY: { NON_SUBSCRIPTION: 'NON_SUBSCRIPTION' },
    configure: jest.fn(),
    logIn: jest.fn(),
    isAnonymous: jest.fn(),
    logOut: jest.fn(),
    syncPurchasesForResult: jest.fn(),
    getProducts: jest.fn(),
    purchaseStoreProduct: jest.fn(),
  },
}));

const sdk = jest.mocked(RevenueCat);
const PRODUCT = { identifier: 'ad_free_1m', title: '광고 제거 1개월', priceString: '가격' };
const never = () => new Promise<never>(() => undefined);
const failure = (code: PURCHASES_ERROR_CODE) =>
  Object.assign(new Error('SDK의 설명'), {
    code,
    userInfo: { readableErrorCode: 'x' },
    underlyingErrorMessage: '',
    userCancelled: null,
  });
const createPurchases = (productIds = new Set(['ad_free_1m'])) =>
  createRevenueCatPurchases({ apiKey: 'key', productIds });

beforeEach(() => {
  jest.resetAllMocks();
  sdk.getProducts.mockResolvedValue([PRODUCT] as never);
});

test('키는 개발 중이면 Test Store, 출시 앱이면 플랫폼의 것입니다(D99 ②)', () => {
  expect(revenueCatApiKey('android')).toMatch(/^test_/);
  expect(revenueCatApiKey('ios')).toMatch(/^test_/);
  expect(revenueCatApiKey('android', null)).toMatch(/^goog_/);
  expect(revenueCatApiKey('ios', null)).toMatch(/^appl_/);
});

test('처음 부를 때 한 번만 설정하고, 실패했으면 다음에 다시 합니다', async () => {
  sdk.configure.mockImplementationOnce(() => {
    throw new Error('설정 실패');
  });
  const purchases = createPurchases();
  expect(sdk.configure).not.toHaveBeenCalled();
  await expect(purchases.logIn('a')).rejects.toThrow('설정 실패');
  expect(sdk.logIn).not.toHaveBeenCalled();

  await purchases.logIn('a');
  await purchases.sync();
  expect(sdk.configure.mock.calls).toEqual([[{ apiKey: 'key' }], [{ apiKey: 'key' }]]);
  expect(sdk.logIn.mock.calls).toEqual([['a']]);
  expect(sdk.syncPurchasesForResult).toHaveBeenCalledTimes(1);
});

test('연결하지 못하면 OfflineError, 그 밖의 실패는 코드만 남깁니다(D64)', async () => {
  const purchases = createPurchases();
  for (const code of [
    PURCHASES_ERROR_CODE.NETWORK_ERROR,
    PURCHASES_ERROR_CODE.OFFLINE_CONNECTION_ERROR,
  ]) {
    sdk.logIn.mockRejectedValueOnce(failure(code));
    await expect(purchases.logIn('a')).rejects.toBeInstanceOf(OfflineError);
  }
  sdk.logIn.mockRejectedValueOnce(failure(PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR));
  await expect(purchases.logIn('a')).rejects.toEqual(
    new SdkFailure(`purchases.${PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR}`),
  );
});

test('이미 익명이면 로그아웃을 부르지 않습니다(SDK가 오류를 냄)', async () => {
  const purchases = createPurchases();
  sdk.isAnonymous.mockResolvedValueOnce(true);
  await purchases.logOut();
  expect(sdk.logOut).not.toHaveBeenCalled();
  sdk.isAnonymous.mockResolvedValueOnce(false);
  await purchases.logOut();
  expect(sdk.logOut).toHaveBeenCalledTimes(1);
});

test('상품은 광고 제거권 id로 받고, id가 없으면 SDK를 부르지 않습니다', async () => {
  await expect(createPurchases().products()).resolves.toEqual([
    { id: 'ad_free_1m', title: '광고 제거 1개월', priceLabel: '가격' },
  ]);
  expect(sdk.getProducts.mock.calls).toEqual([[['ad_free_1m'], 'NON_SUBSCRIPTION']]);

  jest.clearAllMocks();
  await expect(createPurchases(new Set()).products()).resolves.toEqual([]);
  expect(sdk.configure).not.toHaveBeenCalled();
});

test('삽니다. 그만두면 오류가 아닙니다', async () => {
  const purchases = createPurchases();
  await expect(purchases.buy('ad_free_1m')).resolves.toBe('bought');
  expect(sdk.purchaseStoreProduct.mock.calls).toEqual([[PRODUCT]]);

  sdk.purchaseStoreProduct.mockRejectedValueOnce(
    failure(PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR),
  );
  await expect(purchases.buy('ad_free_1m')).resolves.toBe('cancelled');

  sdk.purchaseStoreProduct.mockRejectedValueOnce(failure(PURCHASES_ERROR_CODE.NETWORK_ERROR));
  await expect(purchases.buy('ad_free_1m')).rejects.toBeInstanceOf(OfflineError);

  sdk.getProducts.mockResolvedValueOnce([]);
  await expect(purchases.buy('ad_free_1m')).rejects.toEqual(new SdkFailure('purchases.no_product'));
});

test('상품과 내역 맞추기는 오래 걸리면 그만두고, 구매는 기다립니다', async () => {
  jest.useFakeTimers();
  sdk.syncPurchasesForResult.mockImplementation(never);
  sdk.getProducts.mockImplementationOnce(never);
  sdk.purchaseStoreProduct.mockImplementation(never);
  const purchases = createPurchases();
  const waiting = [
    expect(purchases.products()).rejects.toBeInstanceOf(TimeoutError),
    expect(purchases.sync()).rejects.toBeInstanceOf(TimeoutError),
  ];
  const onSettled = jest.fn();
  void purchases.buy('ad_free_1m').finally(onSettled);
  await jest.advanceTimersByTimeAsync(STORE_TIMEOUT_MS);
  await Promise.all(waiting);
  expect(onSettled).not.toHaveBeenCalled();
  jest.useRealTimers();
});
