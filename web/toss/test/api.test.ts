import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Person } from "../src/birth/types.ts";
import { ApiError } from "../src/api/error.ts";
import { createContentApi, createRequest } from "../src/api/http.ts";
import { createSession, type Token } from "../src/api/session.ts";

const token = (accessToken: string, minutes = 60): Token => ({ accessToken, expiresAt: new Date(Date.now() + minutes * 60_000).toISOString() });
const signal = new AbortController().signal;

beforeEach(() => { vi.useFakeTimers({ now: new Date("2026-12-29T00:00:00Z") }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

test("동시에 셋이 불러도 코드는 한 번만 받음", async () => {
  const authCode = vi.fn(() => Promise.resolve("code"));
  const session = createSession(authCode, () => Promise.resolve(token("a")));
  expect(await Promise.all([session.token(), session.token(), session.token()])).toEqual(["a", "a", "a"]);
  expect(authCode).toHaveBeenCalledTimes(1);
});

test("만료 1분 전이면 새로 받고, 동시에 불러도 한 번만 받음", async () => {
  const exchange = vi.fn().mockResolvedValueOnce(token("a")).mockResolvedValue(token("b", 180));
  const session = createSession(() => Promise.resolve("code"), exchange);
  await session.token();
  vi.advanceTimersByTime(58 * 60_000);
  expect(await session.token()).toBe("a");
  vi.advanceTimersByTime(60_000);
  expect(await Promise.all([session.token(), session.token()])).toEqual(["b", "b"]);
  expect(exchange).toHaveBeenCalledTimes(2);
});

test("받기에 실패하면 다음 호출이 다시 함", async () => {
  const exchange = vi.fn().mockRejectedValueOnce(new Error("끊김")).mockResolvedValue(token("a"));
  const session = createSession(() => Promise.resolve("code"), exchange);
  await expect(session.token()).rejects.toThrow("끊김");
  expect(await session.token()).toBe("a");
});

function server(...answers: readonly [status: number, body: unknown][]) {
  const queue = [...answers];
  const fetchMock = vi.fn<typeof fetch>(() => {
    const [status, body] = queue.shift() ?? [200, {}];
    return Promise.resolve(new Response(JSON.stringify(body), { status }));
  });
  vi.stubGlobal("fetch", fetchMock);
  let count = 0;
  const session = createSession(() => Promise.resolve("code"), () => Promise.resolve(token(`token-${String(++count)}`)));
  return { fetchMock, request: createRequest("https://server.test", session) };
}

const authorization = (call: Parameters<typeof fetch> | undefined) => new Headers(call?.[1]?.headers).get("authorization");

test("401이면 토큰을 새로 받아 한 번 다시 함", async () => {
  const { fetchMock, request } = server([401, {}], [200, { ok: true }]);
  expect(await request("/v1/x")).toEqual({ ok: true });
  expect(fetchMock.mock.calls.map(authorization)).toEqual(["Bearer token-1", "Bearer token-2"]);
});

test("두 번째 401은 오류이고 더 부르지 않음", async () => {
  const { fetchMock, request } = server([401, {}], [401, {}]);
  await expect(request("/v1/x")).rejects.toMatchObject({ status: 401 });
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test("오류 글에 토큰과 본문이 없음", async () => {
  const { request } = server([422, { code: "birth.invalid", detail: "가람 1990-05-15" }]);
  const error: unknown = await request("/v1/x", { method: "POST", body: { name: "가람" } }).catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ApiError);
  expect(String(error)).toBe("ApiError: server 오류 422 birth.invalid");
});

test.each([
  [200, {}, "granted"],
  [409, { code: "order.pending" }, "retry"],
  [409, { code: "order.refunded" }, "refunded"],
  [404, { code: "order.not_found" }, "not-found"],
  [429, {}, "retry"],
  [503, {}, "retry"],
] as const)("주문 확인 %i %j → %s", async (status, body, expected) => {
  expect(await createContentApi(server([status, body]).request).confirmOrder("order", signal)).toBe(expected);
});

test("이 콘텐츠의 티켓만 냄", async () => {
  const { request } = server([200, { items: [{ id: "a", contentId: "new-year-2027", createdAt: "2026-12-29T00:00:00Z" }, { id: "b", contentId: "new-year-2028", createdAt: "2026-12-29T00:00:00Z" }] }]);
  expect(await createContentApi(request).unusedTickets()).toEqual([{ id: "a" }]);
});

const PERSON: Person = {
  name: "가람",
  birth: { calendar: "lunar", date: { year: 1990, month: 5, day: 30 }, isLeapMonth: true, time: { status: "unknown" }, gender: "male", timezone: "Asia/Seoul", place: { status: "not_asked" } },
};

test("결제 전 확인: 통과면 양력 생일(전의 server는 204), 422면 까닭, 답이 없으면 던짐", async () => {
  const { fetchMock, request } = server([200, { solarBirthDate: "1990-07-21" }], [422, { code: "birth.too_young" }], [503, {}]);
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
  const api = createContentApi(request);
  expect(await api.check(PERSON)).toEqual({ kind: "accepted" });
  expect(await api.check(PERSON)).toEqual({ kind: "accepted", solarBirthDate: "1990-07-21" });
  expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual(PERSON);
  expect(await api.check(PERSON)).toEqual({ kind: "rejected", code: "birth.too_young" });
  await expect(api.check(PERSON)).rejects.toMatchObject({ status: 503 });
});

test.each([
  [201, { number: "A" }, { kind: "made", report: { number: "A" } }],
  [404, { code: "ticket.not_found" }, { kind: "ticket-unusable" }],
  [404, { code: "report.not_found" }, { kind: "ticket-unusable" }],
  [409, { code: "order.refunded" }, { kind: "ticket-unusable" }],
  [422, { code: "birth.invalid" }, { kind: "rejected", code: "birth.invalid" }],
])("리포트 만들기 %i %j", async (status, body, expected) => {
  expect(await createContentApi(server([status, body]).request).createReport("ticket", PERSON)).toEqual(expected);
});

test("도시에서 한국은 뺌", async () => {
  const { request } = server([200, { items: [{ id: "1", country: "KR" }, { id: "2", country: "US" }] }]);
  expect(await createContentApi(request).cities("가", signal)).toEqual([{ id: "2", country: "US" }]);
});

test("없는 리포트는 null, server 오류는 던짐", async () => {
  const api = createContentApi(server([404, { code: "report.not_found" }], [503, {}]).request);
  expect(await api.report("A")).toBeNull();
  await expect(api.report("A")).rejects.toMatchObject({ status: 503 });
});
