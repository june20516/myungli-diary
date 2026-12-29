// server 호출. 오류에는 상태와 문제 코드만 담고, 토큰과 본문(이름, 생년월일)은 담지 않습니다.
import { CONTENT_ID } from "../config.ts";
import type { ConfirmResult, ContentApi, Ticket } from "./port.ts";
import type { Session, Token } from "./session.ts";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string | null;

  constructor(status: number, code: string | null) {
    super(`server 오류 ${String(status)} ${code ?? ""}`.trim());
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export interface RequestOptions {
  readonly method?: "GET" | "POST" | "DELETE";
  readonly body?: unknown;
  readonly signal?: AbortSignal;
}

export type Request = (path: string, options?: RequestOptions) => Promise<unknown>;

async function problemCode(response: Response): Promise<string | null> {
  const problem: unknown = await response.json().catch(() => null);
  return typeof problem === "object" && problem !== null && "code" in problem && typeof problem.code === "string" ? problem.code : null;
}

async function send(origin: string, path: string, { method = "GET", body, signal }: RequestOptions, token: string | null): Promise<unknown> {
  const response = await fetch(`${origin}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...(token === null ? {} : { authorization: `Bearer ${token}` }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    ...(signal === undefined ? {} : { signal }),
    credentials: "omit",
  });
  if (!response.ok) throw new ApiError(response.status, await problemCode(response));
  return response.status === 204 ? null : response.json();
}

export function exchangeCode(origin: string): (code: string) => Promise<Token> {
  return async (code) => (await send(origin, "/v1/content/toss/session", { method: "POST", body: { code } }, null)) as Token;
}

/** 토큰을 붙여 부르고, 401이면 토큰을 새로 받아 한 번만 다시 합니다. */
export function createRequest(origin: string, session: Session): Request {
  return async (path, options = {}) => {
    try {
      return await send(origin, path, options, await session.token());
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
      session.expire();
      return send(origin, path, options, await session.token());
    }
  };
}

const CONFIRM_RESULTS: Readonly<Record<string, ConfirmResult>> = {
  "order.pending": "retry",
  "order.refunded": "refunded",
  "order.not_found": "not-found",
};

function confirmResult(error: unknown): ConfirmResult {
  if (!(error instanceof ApiError)) throw error;
  const result = CONFIRM_RESULTS[error.code ?? ""];
  if (result !== undefined) return result;
  if (error.status === 429 || error.status >= 500) return "retry";
  throw error;
}

/** 주문과 티켓(#1906). 리포트 호출은 계약(PR #1932)이 병합되면 더합니다. */
export function createOrderApi(request: Request): Pick<ContentApi, "confirmOrder" | "unusedTickets"> {
  return {
    confirmOrder: (orderId, signal) => request("/v1/content/orders", { method: "POST", body: { orderId }, signal }).then(() => "granted" as const, confirmResult),
    async unusedTickets() {
      const { items } = (await request("/v1/content/tickets")) as { items: readonly (Ticket & { contentId: string })[] };
      return items.filter(({ contentId }) => contentId === CONTENT_ID).map(({ id }) => ({ id }));
    },
  };
}
