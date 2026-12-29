// server에서 쓰는 것의 전부. 진짜는 http.ts, 가짜는 fake.ts입니다.
import type { Birth, Person } from "../birth/types.ts";

/** server가 모르는 상태를 더 줄 수 있습니다. 그때는 열 수 없는 리포트로 다룹니다. */
export type ReportStatus = "making" | "ready" | "failed" | "refunded" | (string & {});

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

/** server가 이름이나 사주 정보를 받지 않은 까닭(422 코드, 예 birth.too_young). */
export interface Rejected {
  readonly kind: "rejected";
  readonly code: string;
}

export type CreateResult =
  | { readonly kind: "made"; readonly report: ReportSummary }
  /** 환불됐거나 없는 티켓 */
  | { readonly kind: "ticket-unusable" }
  /** 티켓은 쓰지 않은 채로 남음 */
  | Rejected;

export interface ContentApi {
  /** 결제 전에 이름과 사주 정보를 확인합니다. 받을 수 있으면 null입니다. */
  check(person: Person): Promise<Rejected | null>;
  /** 같은 주문을 여러 번 확인해도 티켓은 한 장입니다. */
  confirmOrder(orderId: string, signal: AbortSignal): Promise<ConfirmResult>;
  /** 아직 쓰지 않은 신년 리포트 티켓 */
  unusedTickets(): Promise<readonly Ticket[]>;
  /** 같은 티켓으로 다시 부르면 처음 만든 리포트를 돌려줍니다. */
  createReport(ticketId: string, person: Person): Promise<CreateResult>;
  /** 실패한 리포트를 티켓 없이 다시 만듭니다. */
  retryReport(number: string): Promise<ReportSummary>;
  /** body의 모양은 #1918 계약에서 만든 타입으로 바꿉니다(plan Task 8). */
  report(number: string): Promise<{ readonly summary: ReportSummary; readonly body: unknown }>;
  reports(): Promise<readonly ReportSummary[]>;
  deleteReport(number: string): Promise<void>;
}
