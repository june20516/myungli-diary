/** 모든 통신 실패를 하나로 모은 타입입니다. 사용자 문구는 따로 고릅니다. */
export abstract class AppError extends Error {
  // 배포 번들에서 클래스 이름이 줄어도 보고에 남는 이름이 같게 직접 적습니다.
  abstract override readonly name: string;
}

/** 네트워크에 연결할 수 없습니다. */
export class OfflineError extends AppError {
  override readonly name = 'OfflineError';
}

/** 연결이나 응답을 기다리는 시간이 초과됐습니다. */
export class TimeoutError extends AppError {
  override readonly name = 'TimeoutError';
}

/** problem 본문의 `errors[]` 한 항목. */
export interface FieldProblem {
  /** 위반 위치(JSON Pointer 또는 매개변수 이름). */
  readonly pointer: string;
  /** 위반 code. 예: `required_by_status` */
  readonly code: string;
}

/** server가 보낸 RFC 9457 problem+json 오류입니다. */
export class ProblemError extends AppError {
  override readonly name = 'ProblemError';
  /** 사용자 문구를 고르는 기준. */
  readonly code: string;
  /** HTTP status. */
  readonly status: number;
  readonly fieldErrors: readonly FieldProblem[];
  /** 문의 때 server 로그를 찾는 값. 없으면 빈 문자열입니다. */
  readonly traceId: string;

  constructor(problem: {
    code: string;
    status: number;
    fieldErrors: readonly FieldProblem[];
    traceId: string;
  }) {
    super(problem.code);
    this.code = problem.code;
    this.status = problem.status;
    this.fieldErrors = problem.fieldErrors;
    this.traceId = problem.traceId;
  }
}

/** 그 밖의 예상하지 못한 실패입니다(취소, 인증서 오류, problem이 아닌 응답 등). 원인은 `cause`입니다. */
export class UnexpectedError extends AppError {
  override readonly name = 'UnexpectedError';

  constructor(cause: unknown) {
    super('예상하지 못한 오류', { cause });
  }
}
