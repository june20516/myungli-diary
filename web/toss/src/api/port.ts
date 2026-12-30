// server에서 쓰는 것의 전부. 진짜는 http.ts, 가짜는 fake.ts입니다.
import type { Birth, Person } from "../birth/types.ts";
import type { NewYearReport, RenderedText } from "../report/types.ts";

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
  /** 1990-07-07 모양. 계약 1.21.0 전의 server는 주지 않습니다. */
  readonly solarBirthDate?: string;
  readonly status: ReportStatus;
  readonly createdAt: string;
  /** 하루 한 글자의 등급(v, g, n, c). 완성된 리포트에만 있습니다(AQ8-R9). */
  readonly dayLevels?: string;
  /** 그해의 제목. 목록의 완성된 리포트에만 있습니다(계약 1.23.0). */
  readonly title?: RenderedText;
}

/** granted: 티켓이 기록됨(이미 있어도). retry: 잠시 뒤 다시. */
export type ConfirmResult = "granted" | "refunded" | "not-found" | "retry";

/** server가 이름이나 사주 정보를 받지 않은 까닭(422 코드, 예 birth.too_young). */
export interface Rejected {
  readonly kind: "rejected";
  readonly code: string;
}

/** 결제 전 확인의 답 */
export type CheckResult = { readonly kind: "accepted"; readonly solarBirthDate?: string } | Rejected;

export type CreateResult =
  | { readonly kind: "made"; readonly report: ReportSummary }
  /** 환불됐거나 없는 티켓 */
  | { readonly kind: "ticket-unusable" }
  /** 티켓은 쓰지 않은 채로 남음 */
  | Rejected;

/** 태어난 곳으로 고를 도시. */
export interface City {
  readonly id: string;
  readonly name: string;
  /** ISO 3166-1 alpha-2 */
  readonly country: string;
  readonly countryName: string;
  readonly regionName?: string;
  readonly timezone: string;
}

export interface ContentApi {
  /** 이름의 앞부분으로 찾은 한국 밖 도시(AQ8-R1) */
  cities(query: string, signal: AbortSignal): Promise<readonly City[]>;
  /** 결제 전에 이름과 사주 정보를 확인합니다. */
  check(person: Person): Promise<CheckResult>;
  /** 같은 주문을 여러 번 확인해도 티켓은 한 장입니다. */
  confirmOrder(orderId: string, signal: AbortSignal): Promise<ConfirmResult>;
  /** 아직 쓰지 않은 신년 리포트 티켓 */
  unusedTickets(): Promise<readonly Ticket[]>;
  /** 같은 티켓으로 다시 부르면 처음 만든 리포트를 돌려줍니다. */
  createReport(ticketId: string, person: Person): Promise<CreateResult>;
  /** 실패한 리포트를 티켓 없이 다시 만듭니다. */
  retryReport(number: string): Promise<ReportSummary>;
  /** 지웠거나 볼 수 없는 리포트면 null, body는 완성된 리포트에만 있습니다. */
  report(number: string): Promise<{ readonly summary: ReportSummary; readonly body: NewYearReport | null } | null>;
  reports(): Promise<readonly ReportSummary[]>;
  deleteReport(number: string): Promise<void>;
}
