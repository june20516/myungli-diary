// 시험 화면의 가짜 server. 앱을 다시 열어도 티켓과 리포트가 남고, 만드는 데 잠깐 걸립니다.
import { ApiError } from "../src/api/error.ts";
import { createFakeServer, type FakeServer } from "../src/api/fake.ts";
import type { ContentApi } from "../src/api/port.ts";
import { REPORTS } from "./reports.ts";
import { SERVER_KEY, readOutcome, readReportKind } from "./shared.ts";

const ANSWER_MS = 300;
const MAKING_MS = 3_000;

type Saved = Pick<FakeServer, "tickets" | "made">;

export function createPreviewServer(): ContentApi {
  const server = createFakeServer();
  server.newStatus = "making";
  server.now = () => new Date();
  server.body = () => REPORTS[readReportKind()];
  const startedAt = new Map<string, number>();

  const saved = localStorage.getItem(SERVER_KEY);
  if (saved !== null) {
    const { tickets, made } = JSON.parse(saved) as Saved;
    server.tickets.push(...tickets);
    server.made.push(...made);
  }

  /** 만들기 시작한 지 MAKING_MS가 지난 리포트를 끝냅니다. */
  const settle = (report: FakeServer["made"][number]): FakeServer["made"][number] => {
    const outcome = readOutcome();
    const started = startedAt.get(report.number) ?? Date.parse(report.createdAt);
    if (report.status !== "making" || outcome === "slow" || Date.now() - started < MAKING_MS) return report;
    return { ...report, status: outcome === "failed" ? "failed" : "ready" };
  };

  const answer = async <T,>(call: () => Promise<T>): Promise<T> => {
    await new Promise((resolve) => { setTimeout(resolve, ANSWER_MS); });
    if (readOutcome() === "offline") throw new Error("연결 끊김");
    if (readOutcome() === "error") throw new ApiError(503, "unavailable");
    server.made.splice(0, server.made.length, ...server.made.map(settle));
    const result = await call();
    localStorage.setItem(SERVER_KEY, JSON.stringify({ tickets: server.tickets, made: server.made } satisfies Saved));
    return result;
  };

  return {
    cities: (query, signal) => answer(() => server.cities(query, signal)),
    check: (person) => answer(() => server.check(person)),
    confirmOrder: (orderId, signal) => answer(() => server.confirmOrder(orderId, signal)),
    unusedTickets: () => answer(() => server.unusedTickets()),
    createReport: (ticketId, person) => answer(() => server.createReport(ticketId, person)),
    retryReport: (number) => answer(() => {
      startedAt.set(number, Date.now());
      return server.retryReport(number);
    }),
    report: (number) => answer(() => server.report(number)),
    // 최근에 산 것부터(server 계약과 같음)
    reports: () => answer(async () => [...(await server.reports())].reverse()),
    deleteReport: (number) => answer(() => server.deleteReport(number)),
  };
}
