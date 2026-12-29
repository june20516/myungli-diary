import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createFakeServer } from "../src/api/fake.ts";
import { GRANT_LIMIT_MS, grantOrder } from "../src/purchase/grant.ts";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

test("기록되면 true", async () => {
  expect(await grantOrder(createFakeServer(), "order")).toBe(true);
});

test.each(["not-found", "refunded"] as const)("%s면 다시 하지 않고 false", async (answer) => {
  const api = createFakeServer();
  api.confirmAnswers.push(answer);
  const confirm = vi.spyOn(api, "confirmOrder");
  expect(await grantOrder(api, "order")).toBe(false);
  expect(confirm).toHaveBeenCalledTimes(1);
});

test("끊기거나 아직이면 1초, 2초, 4초 뒤 다시 함", async () => {
  const api = createFakeServer();
  api.confirmAnswers.push("retry", "offline", "retry");
  const confirm = vi.spyOn(api, "confirmOrder");
  const granted = grantOrder(api, "order");
  const calls: number[] = [];
  for (const ms of [999, 1, 1_999, 1, 3_999, 1]) {
    await vi.advanceTimersByTimeAsync(ms);
    calls.push(confirm.mock.calls.length);
  }
  expect(calls).toEqual([1, 2, 2, 3, 3, 4]);
  expect(await granted).toBe(true);
});

test("답이 없으면 25초에 요청을 끊고 false", async () => {
  const api = createFakeServer();
  api.confirmAnswers.push("hang");
  const confirm = vi.spyOn(api, "confirmOrder");
  const settled = vi.fn();
  void grantOrder(api, "order").then(settled);
  await vi.advanceTimersByTimeAsync(GRANT_LIMIT_MS - 1);
  expect(settled).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(settled).toHaveBeenCalledWith(false);
  expect(confirm.mock.calls[0]?.[1].aborted).toBe(true);
});

test("계속 아직이면 상한에서 false이고 더 부르지 않음", async () => {
  const api = createFakeServer();
  const confirm = vi.spyOn(api, "confirmOrder").mockResolvedValue("retry");
  const granted = grantOrder(api, "order");
  await vi.advanceTimersByTimeAsync(GRANT_LIMIT_MS);
  expect(await granted).toBe(false);
  const calls = confirm.mock.calls.length;
  await vi.advanceTimersByTimeAsync(GRANT_LIMIT_MS);
  expect(confirm).toHaveBeenCalledTimes(calls);
});
