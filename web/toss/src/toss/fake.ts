// 토스 밖에서 쓰는 가짜 토스. 결제가 끊기는 상황을 고를 수 있습니다. 토스에 올리는 묶음에는 들어가지 않습니다(check/dist.ts).
import { FAKE_MARK } from "../fake-mark.ts";
import type { PendingOrder, Product, PurchaseFailure, TossPort } from "./port.ts";

export type Scenario =
  | "success"
  | PurchaseFailure
  /** 결제만 되고 지급 콜백이 오기 전에 앱이 꺼짐 */
  | "closed-before-grant"
  /** server에는 지급이 기록됐고, 토스가 결과를 알리기 전에 앱이 꺼짐 */
  | "closed-after-grant"
  /** 오래된 토스 앱 */
  | "old-app"
  /** 상품과 가격을 받지 못함 */
  | "no-price";

export interface FakeState {
  readonly pending: readonly PendingOrder[];
  readonly stored: Readonly<Record<string, string>>;
}

export interface FakeOptions {
  readonly scenario: () => Scenario;
  /** 앱을 다시 열어도 남는 것(토스 서버의 주문, 기기 저장소). 브라우저에서는 localStorage에 둡니다. */
  readonly state?: { read(): FakeState; write(state: FakeState): void };
  readonly authCode?: () => string;
  readonly newOrderId?: () => string;
  readonly onShare?: (text: string) => void;
  /** 결제 도중 앱이 꺼지는 상황이 됨 */
  readonly onClosed?: () => void;
  readonly onSaveFile?: TossPort["saveFile"];
}

export const FAKE_PRODUCT: Product = { sku: "fake-new-year-2027", displayName: "2027 신년 리포트", displayAmount: "가격 표시" };

/** 결제가 되지 않고 끝나는 상황. 나머지 실패는 결제된 주문이 남습니다. */
const UNPAID: ReadonlySet<Scenario> = new Set(["canceled", "unsupported-environment", "unknown", "pending"]);

export function memoryState(): NonNullable<FakeOptions["state"]> {
  let state: FakeState = { pending: [], stored: {} };
  return { read: () => state, write: (next) => { state = next; } };
}

export function createFakeToss({ scenario, state = memoryState(), authCode, newOrderId, onShare, onSaveFile, onClosed }: FakeOptions): TossPort {
  const setPending = (pending: readonly PendingOrder[]) => { state.write({ ...state.read(), pending }); };
  /** 앱이 꺼져 답이 오지 않습니다. */
  const closed = () => {
    onClosed?.();
    return new Promise<never>(() => undefined);
  };
  const complete = (orderId: string) => { setPending(state.read().pending.filter((order) => order.orderId !== orderId)); };
  return {
    authCode: () => Promise.resolve(authCode?.() ?? `${FAKE_MARK}-code`),
    canPurchase: () => scenario() !== "old-app",
    products: () => (scenario() === "no-price" ? Promise.reject(new Error(`${FAKE_MARK} 상품을 받지 못함`)) : Promise.resolve([FAKE_PRODUCT])),
    async purchase(sku, grant) {
      const now = scenario();
      if (UNPAID.has(now)) return { ok: false, reason: now as PurchaseFailure };
      const orderId = newOrderId?.() ?? crypto.randomUUID();
      setPending([...state.read().pending, { orderId, sku }]);
      if (now === "store-verification") return { ok: false, reason: now };
      if (now === "closed-before-grant") return closed();
      if (now === "not-granted" || !(await grant(orderId))) return { ok: false, reason: "not-granted" };
      if (now === "closed-after-grant") return closed();
      complete(orderId);
      return { ok: true, orderId };
    },
    pendingOrders: () => Promise.resolve(state.read().pending),
    completeGrant: (orderId) => { complete(orderId); return Promise.resolve(); },
    storage: {
      get: (key) => Promise.resolve(state.read().stored[key] ?? null),
      set: (key, value) => { state.write({ ...state.read(), stored: { ...state.read().stored, [key]: value } }); return Promise.resolve(); },
      remove: (key) => {
        const stored = Object.fromEntries(Object.entries(state.read().stored).filter(([name]) => name !== key));
        state.write({ ...state.read(), stored });
        return Promise.resolve();
      },
    },
    share: (text) => { onShare?.(text); return Promise.resolve(); },
    saveFile: (file) => onSaveFile?.(file) ?? Promise.resolve(),
    openAppUpdate: () => Promise.resolve(),
    copyText: (text) => navigator.clipboard.writeText(text),
    platform: () => (/iPhone|iPad/.test(navigator.userAgent) ? "ios" : "android"),
    openUrl: (url) => { window.open(url, "_blank", "noopener"); return Promise.resolve(); },
  };
}
