import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createFakeServer } from "../src/api/fake.ts";
import { GRANT_LIMIT_MS } from "../src/purchase/grant.ts";
import { restoreOrders } from "../src/purchase/restore.ts";
import { createFakeToss, memoryState, type Scenario } from "../src/toss/fake.ts";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

function withOrders(orderIds: readonly string[], scenario: Scenario = "success") {
  const state = memoryState();
  state.write({ pending: orderIds.map((orderId) => ({ orderId, sku: "sku" })), stored: {} });
  return createFakeToss({ scenario: () => scenario, state });
}

test("주문 하나가 실패해도 나머지를 지급함", async () => {
  const toss = withOrders(["a", "b", "c"]);
  const api = createFakeServer();
  vi.spyOn(api, "confirmOrder").mockImplementation((id) => Promise.resolve(id === "b" ? "retry" : "granted"));
  const complete = vi.spyOn(toss, "completeGrant");
  const restored = restoreOrders(toss, api);
  await vi.advanceTimersByTimeAsync(GRANT_LIMIT_MS);
  expect(await restored).toEqual({ granted: 2, failed: 1 });
  expect(complete.mock.calls).toEqual([["a"], ["c"]]);
  expect(await toss.pendingOrders()).toEqual([{ orderId: "b", sku: "sku" }]);
});

test("server에 이미 있는 주문은 토스에 알리기만 하고 티켓이 늘지 않음", async () => {
  const api = createFakeServer();
  await api.confirmOrder("a", new AbortController().signal);
  const toss = withOrders(["a"]);
  await restoreOrders(toss, api);
  expect(api.tickets).toHaveLength(1);
  expect(await toss.pendingOrders()).toEqual([]);
});

test("토스에 알리지 못해도 지급한 것으로 셈", async () => {
  const toss = withOrders(["a"]);
  vi.spyOn(toss, "completeGrant").mockRejectedValue(new Error("끊김"));
  expect(await restoreOrders(toss, createFakeServer())).toEqual({ granted: 1, failed: 0 });
});

test.each(["refunded", "not-found"] as const)("지급할 것이 없는 주문(%s)은 실패로 세지 않고 토스에 알리지도 않음", async (answer) => {
  const toss = withOrders(["a"]);
  const api = createFakeServer();
  api.confirmAnswers.push(answer);
  const complete = vi.spyOn(toss, "completeGrant");
  expect(await restoreOrders(toss, api)).toEqual({ granted: 0, failed: 0 });
  expect(complete).not.toHaveBeenCalled();
});

test("오래된 토스 앱에서는 토스를 부르지 않음", async () => {
  const toss = withOrders(["a"], "old-app");
  const pending = vi.spyOn(toss, "pendingOrders");
  expect(await restoreOrders(toss, createFakeServer())).toEqual({ granted: 0, failed: 0 });
  expect(pending).not.toHaveBeenCalled();
});
