// server 호출. 오류에는 상태와 문제 코드만 담고, 토큰과 본문(이름, 생년월일)은 담지 않습니다.
import { CONTENT_ID } from "../config.ts";
import { ApiError } from "./error.ts";
import type { CheckResult, City, ConfirmResult, ContentApi, CreateResult, Rejected, ReportSummary, Ticket } from "./port.ts";
import type { NewYearReport } from "../report/types.ts";
import type { Session, Token } from "./session.ts";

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

/** 계약 1.21.0 전의 server는 본문 없이(204) 답합니다. */
function accepted(answer: unknown): CheckResult {
  return { kind: "accepted", ...(answer as { solarBirthDate: string } | null) };
}

/** 이름이나 사주 정보를 받지 않은 답이면 그 까닭, 다른 오류면 던집니다. */
function rejection(error: unknown): Rejected {
  if (error instanceof ApiError && error.status === 422 && error.code !== null) return { kind: "rejected", code: error.code };
  throw error;
}

/** report.not_found: 이 티켓으로 만든 리포트를 이미 지움 */
const UNUSABLE_TICKET = new Set(["ticket.not_found", "order.refunded", "report.not_found"]);

function createFailure(error: unknown): CreateResult {
  if (error instanceof ApiError && UNUSABLE_TICKET.has(error.code ?? "")) return { kind: "ticket-unusable" };
  return rejection(error);
}

export function createContentApi(request: Request): ContentApi {
  const reportPath = (number: string) => `/v1/content/reports/${encodeURIComponent(number)}`;
  return {
    async cities(query, signal) {
      const { items } = (await request(`/v1/cities?lang=ko&q=${encodeURIComponent(query)}`, { signal })) as { items: readonly City[] };
      return items.filter(({ country }) => country !== "KR");
    },
    check: ({ name, birth }) => request("/v1/content/reports/check", { method: "POST", body: { name, birth } }).then(accepted, rejection),
    createReport: (ticketId, { name, birth }) =>
      request("/v1/content/reports", { method: "POST", body: { ticketId, name, birth } }).then((report): CreateResult => ({ kind: "made", report: report as ReportSummary }), createFailure),
    retryReport: async (number) => (await request(`${reportPath(number)}/retry`, { method: "POST" })) as ReportSummary,
    async report(number) {
      try {
        const report = (await request(reportPath(number))) as ReportSummary & { newYear?: NewYearReport };
        return { summary: report, body: report.newYear ?? null };
      } catch (error) {
        if (error instanceof ApiError && error.code === "report.not_found") return null;
        throw error;
      }
    },
    reports: async () => ((await request("/v1/content/reports")) as { items: readonly ReportSummary[] }).items,
    deleteReport: async (number) => { await request(reportPath(number), { method: "DELETE" }); },
    confirmOrder: (orderId, signal) => request("/v1/content/orders", { method: "POST", body: { orderId }, signal }).then(() => "granted" as const, confirmResult),
    async unusedTickets() {
      const { items } = (await request("/v1/content/tickets")) as { items: readonly (Ticket & { contentId: string })[] };
      return items.filter(({ contentId }) => contentId === CONTENT_ID).map(({ id }) => ({ id }));
    },
  };
}
