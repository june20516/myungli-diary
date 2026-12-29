// 주문 하나를 server에 확인시켜 티켓을 기록합니다.
import type { ConfirmResult, ContentApi } from "../api/port.ts";

/** 토스는 지급 콜백을 30초까지 기다립니다. 그 전에 답합니다. */
export const GRANT_LIMIT_MS = 25_000;
const RETRY_MS = [1_000, 2_000, 4_000] as const;

const wait = (ms: number) => new Promise<void>((resolve) => { setTimeout(resolve, ms); });

/** 끊기거나 아직 확인되지 않으면 상한까지 다시 합니다. 상한에 닿으면 retry를 돌려줍니다. */
export async function confirmOrder(api: ContentApi, orderId: string, limitMs = GRANT_LIMIT_MS): Promise<ConfirmResult> {
  const limit = new AbortController();
  const timedOut = new Promise<ConfirmResult>((resolve) => {
    limit.signal.addEventListener("abort", () => { resolve("retry"); });
  });
  const timer = setTimeout(() => { limit.abort(); }, limitMs);

  const confirm = async (): Promise<ConfirmResult> => {
    for (let attempt = 0; !limit.signal.aborted; attempt += 1) {
      const result = await api.confirmOrder(orderId, limit.signal).catch(() => "retry" as const);
      if (result !== "retry") return result;
      await wait(RETRY_MS[Math.min(attempt, RETRY_MS.length - 1)] ?? 0);
    }
    return "retry";
  };

  try {
    return await Promise.race([confirm(), timedOut]);
  } finally {
    clearTimeout(timer);
  }
}

/** 토스의 지급 콜백에 넘깁니다. 티켓이 기록됐을 때만 true입니다. */
export async function grantOrder(api: ContentApi, orderId: string, limitMs = GRANT_LIMIT_MS): Promise<boolean> {
  return (await confirmOrder(api, orderId, limitMs)) === "granted";
}
