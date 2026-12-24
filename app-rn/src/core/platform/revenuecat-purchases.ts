import RevenueCat, { isPurchasesError, PURCHASES_ERROR_CODE } from 'react-native-purchases';

import { OfflineError, TimeoutError } from '../api/app-error';

import { SdkFailure } from './crash-reporter';
import type { Purchases } from './purchases';

// RevenueCat의 공개 SDK 키(#632, D99 ②, A98). 앱 안에 그대로 들어가는 값입니다.
const STORE_KEYS = {
  android: 'goog_QusGlSiIzlZVNWQwzqjGwGZEEhQ',
  ios: 'appl_xtRYyUOVcHmfCoEPftNtNVIZFAp',
} as const;

/** SDK는 출시 앱에서 Test Store 키를 보면 앱을 끝냅니다. 출시 번들에는 글자도 남지 않습니다. */
const TEST_STORE_KEY = __DEV__ ? 'test_VAjkMbgwXttpDENLTNVHVgHblHP' : null;

export const revenueCatApiKey = (platform: 'android' | 'ios', testStoreKey = TEST_STORE_KEY) =>
  testStoreKey ?? STORE_KEYS[platform];

/** 상품을 받거나 내역을 맞출 때 기다리는 시간. 구매는 사용자가 스토어 창을 보는 동안이라 한계가 없습니다. */
export const STORE_TIMEOUT_MS = 15_000;

/** 실제 인앱결제. SDK는 처음 부를 때 한 번 설정하고, 실패하면 다음에 다시 합니다(#684). */
export function createRevenueCatPurchases({
  apiKey,
  productIds,
}: {
  apiKey: string;
  /** 살 수 있는 상품의 id. */
  productIds: ReadonlySet<string>;
}): Purchases {
  let isConfigured = false;

  async function call<T>(action: () => Promise<T>): Promise<T> {
    try {
      if (!isConfigured) RevenueCat.configure({ apiKey });
      isConfigured = true;
      return await action();
    } catch (error) {
      throw failureOf(error);
    }
  }

  return {
    logIn: (accountId) =>
      call(async () => {
        await RevenueCat.logIn(accountId);
      }),
    logOut: () =>
      call(async () => {
        // 이미 익명이면 SDK가 오류를 냅니다.
        if (!(await RevenueCat.isAnonymous())) await RevenueCat.logOut();
      }),
    sync: () =>
      withinLimit(
        call(async () => {
          await RevenueCat.syncPurchasesForResult();
        }),
      ),
    products: async () => {
      if (productIds.size === 0) return [];
      const products = await withinLimit(call(() => storeProducts([...productIds])));
      return products.map(({ identifier, title, priceString }) => ({
        id: identifier,
        title,
        priceLabel: priceString,
      }));
    },
    buy: async (productId) => {
      try {
        await call(async () => {
          const [product] = await storeProducts([productId]);
          if (!product) throw new SdkFailure('purchases.no_product');
          await RevenueCat.purchaseStoreProduct(product);
        });
        return 'bought';
      } catch (error) {
        if (error instanceof PurchaseCancelled) return 'cancelled';
        throw error;
      }
    },
  };
}

/** 광고 제거권은 다시 살 수 있는 소모성이라 구독이 아닌 상품입니다. */
const storeProducts = (ids: string[]) =>
  RevenueCat.getProducts(ids, RevenueCat.PRODUCT_CATEGORY.NON_SUBSCRIPTION);

const CONNECTION_ERRORS: ReadonlySet<PURCHASES_ERROR_CODE> = new Set([
  PURCHASES_ERROR_CODE.NETWORK_ERROR,
  PURCHASES_ERROR_CODE.OFFLINE_CONNECTION_ERROR,
]);

class PurchaseCancelled extends Error {}

/** SDK의 오류를 앱의 오류로 바꿉니다. SDK의 설명은 남기지 않고 코드만 보고합니다(D64). */
function failureOf(error: unknown): unknown {
  if (!isPurchasesError(error)) return error;
  if (error.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) return new PurchaseCancelled();
  if (CONNECTION_ERRORS.has(error.code)) return new OfflineError();
  return new SdkFailure(`purchases.${error.code}`);
}

async function withinLimit<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeUp = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new TimeoutError());
    }, STORE_TIMEOUT_MS);
  });
  try {
    return await Promise.race([work, timeUp]);
  } finally {
    clearTimeout(timer);
  }
}
