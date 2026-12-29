// server에서 쓰는 것의 전부. 진짜는 http.ts, 가짜는 fake.ts입니다.
import type { Birth, Person } from "../birth/types.ts";

export type ReportStatus = "making" | "ready" | "failed" | "refunded";

/** 콘텐츠를 한 번 쓰는 티켓 */
export interface Ticket {
  readonly id: string;
}

export interface ReportSummary {
  /** 문의와 환불 때 쓰는 리포트 번호 */
  readonly number: string;
  readonly name: string;
  readonly birth: Birth;
  readonly status: ReportStatus;
  readonly createdAt: string;
}

/** granted: 티켓이 기록됨(이미 있어도). retry: 잠시 뒤 다시. */
export type ConfirmResult = "granted" | "refunded" | "not-found" | "retry";

export interface ContentApi {
  /** 같은 주문을 여러 번 확인해도 티켓은 한 장입니다. */
  confirmOrder(orderId: string, signal: AbortSignal): Promise<ConfirmResult>;
  /** 아직 쓰지 않은 신년 리포트 티켓 */
  unusedTickets(): Promise<readonly Ticket[]>;
  /** 같은 티켓으로 다시 부르면 처음 만든 리포트를 돌려줍니다. 쓸 수 없는 티켓(환불됨)이면 null입니다. */
  createReport(ticketId: string, person: Person): Promise<ReportSummary | null>;
  /** 실패한 리포트를 티켓 없이 다시 만듭니다. */
  retryReport(number: string): Promise<ReportSummary>;
  /** body의 모양은 #1918 계약에서 만든 타입으로 바꿉니다(plan Task 8). */
  report(number: string): Promise<{ readonly summary: ReportSummary; readonly body: unknown }>;
  reports(): Promise<readonly ReportSummary[]>;
  deleteReport(number: string): Promise<void>;
}
