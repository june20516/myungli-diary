// 토스에서 쓰는 것의 전부. 진짜는 real.ts, 시험과 시험 주소용 가짜는 fake.ts입니다.

export type PurchaseFailure =
  /** 사용자가 결제창을 닫음 */
  | "canceled"
  /** 승인을 기다리는 중 */
  | "pending"
  /** 결제는 됐고 지급이 끝나지 않음 */
  | "not-granted"
  /** 결제는 됐고 스토어 확인에 실패함. 환불은 스토어에 문의 */
  | "store-verification"
  /** 이 기기나 계정에서 살 수 없음 */
  | "unsupported-environment"
  /** 결제됐는지 알 수 없음 */
  | "unknown";

export type PurchaseResult = { readonly ok: true; readonly orderId: string } | { readonly ok: false; readonly reason: PurchaseFailure };

export interface Product {
  readonly sku: string;
  readonly displayName: string;
  /** 토스가 주는 가격 글자. 우리가 만들지 않습니다(D74). */
  readonly displayAmount: string;
}

export interface PendingOrder {
  readonly orderId: string;
  readonly sku: string;
}

export interface TossPort {
  /** server에서 사용자 식별키로 바꿀 일회용 코드 */
  authCode(): Promise<string>;
  /** 구매와 이어 주기에 필요한 기능이 이 토스 앱에 모두 있는지 */
  canPurchase(): boolean;
  products(): Promise<readonly Product[]>;
  /** grant가 true를 돌려줘야 토스가 지급이 끝난 것으로 봅니다(결제 뒤 30초 안). */
  purchase(sku: string, grant: (orderId: string) => Promise<boolean>): Promise<PurchaseResult>;
  /** 결제됐지만 지급이 끝나지 않은 주문. canPurchase()가 true일 때만 부릅니다. */
  pendingOrders(): Promise<readonly PendingOrder[]>;
  completeGrant(orderId: string): Promise<void>;
  readonly storage: {
    get(key: string): Promise<string | null>;
    set(key: string, value: string): Promise<void>;
    remove(key: string): Promise<void>;
  };
  /** 글 뒤에 이 앱을 여는 토스 링크를 붙여 보냅니다. */
  share(text: string): Promise<void>;
  /** 저장할 수 없는 토스 앱이면 던집니다. */
  saveFile(file: { readonly base64: string; readonly name: string; readonly mimeType: string }): Promise<void>;
  openAppUpdate(): Promise<void>;
  copyText(text: string): Promise<void>;
  /** 환불을 신청하는 곳이 기기마다 다릅니다(AQ8-R3). */
  platform(): "ios" | "android";
  /** 약관처럼 법률 안내에 필요한 바깥 페이지 */
  openUrl(url: string): Promise<void>;
}
