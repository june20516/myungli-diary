// 메모리 server. 시험에서 씁니다. 토스에 올리는 묶음에는 들어가지 않습니다(check/dist.ts).
import example from "@examples/new-year-report-me.json";
import type { Birth, Person } from "../birth/types.ts";
import { FAKE_MARK } from "../fake-mark.ts";
import { fakeTags } from "./fake-tags.ts";
import type { City, ConfirmResult, ContentApi, CreateResult, ReportStatus, ReportSummary } from "./port.ts";
import type { LuckLevel, NewYearReport } from "../report/types.ts";

export interface FakeServer extends ContentApi {
  /** 다음 confirmOrder들이 차례로 낼 답. 비면 granted */
  readonly confirmAnswers: (ConfirmResult | "offline" | "hang")[];
  /** 이름이나 사주 정보를 거절하는 코드. null이면 받음 */
  rejects: string | null;
  /** createReport가 끊김. before면 만들기 전, after면 만든 뒤 답만 잃음 */
  createBreaks: "before" | "after" | null;
  /** 새로 만든 리포트의 시각 */
  now: () => Date;
  /** 새로 만든 리포트의 상태 */
  newStatus: ReportStatus;
  readonly tickets: { readonly id: string; readonly orderId: string; used: boolean; reportNumber?: string }[];
  readonly made: ReportSummary[];
}

const FAKE_CITIES: readonly City[] = [
  { id: "5128581", name: "뉴욕", country: "US", countryName: "미국", regionName: "뉴욕주", timezone: "America/New_York" },
  { id: "1261481", name: "뉴델리", country: "IN", countryName: "인도", timezone: "Asia/Kolkata" },
];

const SAMPLE = example.newYear as NewYearReport;
const EXAMPLE: NewYearReport = { ...SAMPLE, tags: fakeTags(SAMPLE.calendar.days) };

const LETTERS: Readonly<Record<LuckLevel, string>> = { very_good: "v", good: "g", neutral: "n", caution: "c" };
const DAY_LEVELS = EXAMPLE.calendar.days.map(({ luckLevel }) => LETTERS[luckLevel]).join("");

const twoDigits = (value: number) => String(value).padStart(2, "0");

/** 양력 생일. 음력은 시험에 쓰는 하루(1990년 윤5월 15일)만 압니다. */
function solarBirthDate({ calendar, date: { year, month, day }, isLeapMonth }: Birth): { readonly solarBirthDate?: string } {
  if (calendar === "solar") return { solarBirthDate: `${String(year)}-${twoDigits(month)}-${twoDigits(day)}` };
  return year === 1990 && month === 5 && day === 15 && isLeapMonth ? { solarBirthDate: "1990-07-07" } : {};
}

const offline = () => new Error(`${FAKE_MARK} 연결 실패`);

export function createFakeServer(): FakeServer {
  const find = (number: string): ReportSummary => {
    const report = server.made.find((made) => made.number === number);
    if (report === undefined) throw new Error("리포트가 없음");
    return report;
  };
  const make = (person: Person): ReportSummary => ({
    ...person, ...solarBirthDate(person.birth), number: `TEST${String(server.tickets.length).padStart(8, "0")}`, status: server.newStatus, createdAt: server.now().toISOString(),
  });
  const made = (report: ReportSummary): CreateResult => ({ kind: "made", report });
  const rejected = () => (server.rejects === null ? null : { kind: "rejected" as const, code: server.rejects });
  const server: FakeServer = {
    confirmAnswers: [],
    rejects: null,
    createBreaks: null,
    now: () => new Date("2026-12-29T00:00:00Z"),
    newStatus: "ready",
    tickets: [],
    made: [],
    cities: (query) => Promise.resolve(FAKE_CITIES.filter(({ name }) => name.startsWith(query))),
    check: ({ birth }) => Promise.resolve(rejected() ?? { kind: "accepted", ...solarBirthDate(birth) }),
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
      const ticket = server.tickets.find(({ id }) => id === ticketId);
      if (ticket?.reportNumber !== undefined) {
        const existing = server.made.find(({ number }) => number === ticket.reportNumber);
        return Promise.resolve(existing === undefined ? { kind: "ticket-unusable" } : made(existing));
      }
      if (ticket === undefined) return Promise.resolve({ kind: "ticket-unusable" });
      const rejection = rejected();
      if (rejection !== null) return Promise.resolve(rejection);
      ticket.used = true;
      const report = make(person);
      server.made.push(report);
      ticket.reportNumber = report.number;
      return server.createBreaks === "after" ? Promise.reject(offline()) : Promise.resolve(made(report));
    },
    retryReport(number) {
      const report: ReportSummary = { ...find(number), status: "making" };
      server.made.splice(server.made.findIndex((made) => made.number === number), 1, report);
      return Promise.resolve(report);
    },
    report(number) {
      const summary = server.made.find((made) => made.number === number);
      return Promise.resolve(summary === undefined ? null : { summary, body: summary.status === "ready" ? EXAMPLE : null });
    },
    reports: () => Promise.resolve(server.made.map((report) => (report.status === "ready" ? { ...report, dayLevels: DAY_LEVELS } : report))),
    deleteReport(number) {
      server.made.splice(server.made.indexOf(find(number)), 1);
      return Promise.resolve();
    },
  };
  return server;
}
