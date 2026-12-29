// 메모리 server. 시험에서 씁니다. 토스에 올리는 묶음에는 들어가지 않습니다(check/dist.ts).
import type { Person } from "../birth/types.ts";
import { FAKE_MARK } from "../fake-mark.ts";
import type { ConfirmResult, ContentApi, CreateResult, ReportStatus, ReportSummary } from "./port.ts";

export interface FakeServer extends ContentApi {
  /** 다음 confirmOrder들이 차례로 낼 답. 비면 granted */
  readonly confirmAnswers: (ConfirmResult | "offline" | "hang")[];
  /** 이름이나 사주 정보를 거절하는 코드. null이면 받음 */
  rejects: string | null;
  /** createReport가 끊김. before면 만들기 전, after면 만든 뒤 답만 잃음 */
  createBreaks: "before" | "after" | null;
  /** 새로 만든 리포트의 상태 */
  newStatus: ReportStatus;
  readonly tickets: { readonly id: string; readonly orderId: string; used: boolean }[];
  readonly made: ReportSummary[];
}

const offline = () => new Error(`${FAKE_MARK} 연결 실패`);

export function createFakeServer(): FakeServer {
  const byTicket = new Map<string, ReportSummary>();
  const find = (number: string): ReportSummary => {
    const report = server.made.find((made) => made.number === number);
    if (report === undefined) throw new Error("리포트가 없음");
    return report;
  };
  const make = (person: Person): ReportSummary => ({
    ...person, number: `TEST${String(server.made.length + 1).padStart(8, "0")}`, status: server.newStatus, createdAt: "2026-12-29T00:00:00Z",
  });
  const made = (report: ReportSummary): CreateResult => ({ kind: "made", report });
  const rejected = () => (server.rejects === null ? null : { kind: "rejected" as const, code: server.rejects });
  const server: FakeServer = {
    confirmAnswers: [],
    rejects: null,
    createBreaks: null,
    newStatus: "ready",
    tickets: [],
    made: [],
    check: () => Promise.resolve(rejected()),
    confirmOrder(orderId) {
      const answer = server.confirmAnswers.shift() ?? "granted";
      if (answer === "hang") return new Promise(() => undefined);
      if (answer === "offline") return Promise.reject(offline());
      if (answer === "granted" && !server.tickets.some((ticket) => ticket.orderId === orderId)) {
        server.tickets.push({ id: `ticket-${orderId}`, orderId, used: false });
      }
      return Promise.resolve(answer);
    },
    unusedTickets: () => Promise.resolve(server.tickets.filter((ticket) => !ticket.used).map(({ id }) => ({ id }))),
    createReport(ticketId, person) {
      if (server.createBreaks === "before") return Promise.reject(offline());
      const existing = byTicket.get(ticketId);
      if (existing !== undefined) return Promise.resolve(made(existing));
      const ticket = server.tickets.find(({ id }) => id === ticketId);
      if (ticket === undefined) return Promise.resolve({ kind: "ticket-unusable" });
      const rejection = rejected();
      if (rejection !== null) return Promise.resolve(rejection);
      ticket.used = true;
      const report = make(person);
      server.made.push(report);
      byTicket.set(ticketId, report);
      return server.createBreaks === "after" ? Promise.reject(offline()) : Promise.resolve(made(report));
    },
    retryReport(number) {
      const report: ReportSummary = { ...find(number), status: "making" };
      server.made.splice(server.made.findIndex((made) => made.number === number), 1, report);
      return Promise.resolve(report);
    },
    report: (number) => Promise.resolve({ summary: find(number), body: null }),
    reports: () => Promise.resolve([...server.made]),
    deleteReport(number) {
      server.made.splice(server.made.indexOf(find(number)), 1);
      return Promise.resolve();
    },
  };
  return server;
}
