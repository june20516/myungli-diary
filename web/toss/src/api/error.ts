/** server가 답한 오류. 연결이 끊긴 것과 구분합니다. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string | null;

  constructor(status: number, code: string | null) {
    super(`server 오류 ${String(status)} ${code ?? ""}`.trim());
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}
