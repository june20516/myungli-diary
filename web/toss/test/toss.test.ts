import { expect, test, vi } from "vitest";
import { purchaseFailure } from "../src/toss/errors.ts";
import { createFakeToss, memoryState, type Scenario } from "../src/toss/fake.ts";

test.each([
  [{ code: "USER_CANCELED" }, "canceled"],
  [{ code: "PAYMENT_PENDING" }, "pending"],
  [{ code: "PRODUCT_NOT_GRANTED_BY_PARTNER" }, "not-granted"],
  [{ code: "TOSS_SERVER_VERIFICATION_FAILED" }, "not-granted"],
  [{ code: "APP_MARKET_VERIFICATION_FAILED" }, "store-verification"],
  [{ code: "INVALID_USER_ENVIRONMENT" }, "unsupported-environment"],
  [{ errorCode: "KOREAN_ACCOUNT_ONLY" }, "unsupported-environment"],
  [{ code: "NETWORK_ERROR" }, "unknown"],
  [{ code: "INTERNAL_ERROR" }, "unknown"],
  [{ code: "constructor" }, "unknown"],
  [new Error("끊김"), "unknown"],
  [undefined, "unknown"],
])("토스 오류 %j → %s", (error, expected) => {
  expect(purchaseFailure(error)).toBe(expected);
});

test.each([
  ["success", 0, true],
  ["canceled", 0, false],
  ["pending", 0, false],
  ["unknown", 0, false],
  ["unsupported-environment", 0, false],
  ["not-granted", 1, false],
  ["store-verification", 1, false],
] as const)("가짜 결제 %s: 덜 끝난 주문 %i개", async (scenario, left, ok) => {
  const toss = createFakeToss({ scenario: () => scenario });
  expect((await toss.purchase("sku", () => Promise.resolve(true))).ok).toBe(ok);
  expect(await toss.pendingOrders()).toHaveLength(left);
});

test("지급 콜백이 false면 주문이 덜 끝난 채 남음", async () => {
  const toss = createFakeToss({ scenario: () => "success" });
  expect(await toss.purchase("sku", () => Promise.resolve(false))).toEqual({ ok: false, reason: "not-granted" });
  expect(await toss.pendingOrders()).toHaveLength(1);
});

test.each([["closed-before-grant", 0], ["closed-after-grant", 1]] as const)("%s: 결제 답이 오지 않고, 다시 열면 주문이 남아 있음", async (scenario: Scenario, granted) => {
  const state = memoryState();
  const grant = vi.fn(() => Promise.resolve(true));
  const settled = vi.fn();
  void createFakeToss({ scenario: () => scenario, state }).purchase("sku", grant).then(settled);
  await vi.waitFor(() => { expect(grant).toHaveBeenCalledTimes(granted); });
  expect(settled).not.toHaveBeenCalled();
  const reopened = createFakeToss({ scenario: () => "success", state });
  const [order] = await reopened.pendingOrders();
  await reopened.completeGrant(order?.orderId ?? "");
  expect(await reopened.pendingOrders()).toEqual([]);
});
