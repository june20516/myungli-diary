// 결제됐지만 지급이 끝나지 않은 주문을 마칩니다. 여러 번 해도 결과가 같습니다.
import type { ContentApi } from "../api/port.ts";
import type { TossPort } from "../toss/port.ts";
import { confirmOrder } from "./grant.ts";

export interface Restored {
  readonly granted: number;
  /** 돈은 냈는데 아직 지급하지 못한 주문. 남아 있으면 새로 결제하지 않습니다. */
  readonly failed: number;
}

/** nothing-to-grant: 환불됐거나, server가 토스에 확인해 이 구매자의 결제된 주문이 아님을 앎 */
type Outcome = "granted" | "failed" | "nothing-to-grant";

async function restoreOrder(toss: TossPort, api: ContentApi, orderId: string): Promise<Outcome> {
  const result = await confirmOrder(api, orderId);
  if (result === "retry") return "failed";
  if (result !== "granted") return "nothing-to-grant";
  // 토스에 알리지 못해도 티켓은 기록됐습니다. 다음에 열 때 알리기만 다시 합니다.
  await toss.completeGrant(orderId).catch(() => undefined);
  return "granted";
}

export async function restoreOrders(toss: TossPort, api: ContentApi): Promise<Restored> {
  if (!toss.canPurchase()) return { granted: 0, failed: 0 };
  const orders = await toss.pendingOrders();
  const outcomes = await Promise.all(orders.map(({ orderId }) => restoreOrder(toss, api, orderId)));
  const count = (outcome: Outcome) => outcomes.filter((each) => each === outcome).length;
  return { granted: count("granted"), failed: count("failed") };
}
