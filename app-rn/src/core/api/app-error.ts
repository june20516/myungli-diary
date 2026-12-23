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
  /** server가 답했지만 problem 형식이 아닐 때의 HTTP status. */
  readonly status: number | undefined;

  constructor(cause: unknown, status?: number) {
    super('예상하지 못한 오류', { cause });
    this.status = status;
  }
}

/** 던져진 값을 화면에 알릴 오류로 바꿉니다. */
export const appErrorOf = (error: unknown): AppError =>
  error instanceof AppError ? error : new UnexpectedError(error);

/** 실패한 응답을 `AppError`로 바꿉니다. 본문을 읽으므로 응답을 다시 쓸 수 없습니다. */
export async function appErrorFrom(response: Response): Promise<AppError> {
  const body =
    mediaTypeOf(response) === 'application/problem+json'
      ? parseObject(await response.text())
      : null;
  if (typeof body?.code !== 'string' || typeof body.status !== 'number') {
    return new UnexpectedError(new Error('problem 형식이 아닌 오류 응답'), response.status);
  }
  return new ProblemError({
    code: body.code,
    // 문구 대역은 본문이 아니라 실제 전송 상태를 따릅니다.
    status: response.status,
    fieldErrors: fieldProblemsOf(body.errors),
    traceId: typeof body.traceId === 'string' ? body.traceId : '',
  });
}

/** `Content-Type`에서 매개변수(charset 등)를 뺀 형식. */
export const mediaTypeOf = (response: Response): string | undefined =>
  response.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase();

function fieldProblemsOf(errors: unknown): FieldProblem[] {
  if (!Array.isArray(errors)) return [];
  return errors.flatMap((item: unknown) =>
    isObject(item) && typeof item.field === 'string' && typeof item.code === 'string'
      ? [{ pointer: item.field, code: item.code }]
      : [],
  );
}

function parseObject(text: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(text);
    return isObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
