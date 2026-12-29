/** 스토어 상품. 이름과 가격은 스토어가 현지화한 글자 그대로입니다. */
export interface StoreProduct {
  readonly id: string;
  readonly title: string;
  readonly priceLabel: string;
}

/** 구매를 마쳤는지, 사용자가 그만뒀는지. */
export type PurchaseOutcome = 'bought' | 'cancelled';

/** 인앱결제(RevenueCat). 연결하지 못하면 `OfflineError`를, 그 밖의 실패는 `SdkFailure`를 던집니다. */
export interface Purchases {
  /** 구매 계정을 앱의 계정 id로 잇습니다. */
  readonly logIn: (accountId: string) => Promise<void>;
  readonly logOut: () => Promise<void>;
  /** 스토어의 구매 내역을 RevenueCat에 다시 맞춥니다. */
  readonly sync: () => Promise<void>;
  /** 살 수 있는 상품. 스토어가 준비되지 않았거나 판매 지역 밖이면 비어 있습니다. */
  readonly products: () => Promise<StoreProduct[]>;
  readonly buy: (productId: string) => Promise<PurchaseOutcome>;
}
