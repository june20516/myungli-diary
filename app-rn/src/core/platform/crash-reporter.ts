import { ProblemError } from '../api/app-error';

/**
 * 보고해도 되는 오류 요약. 원본 오류는 넘기지 않습니다(D64 ②).
 * 오류의 message, cause와 요청, 응답 본문은 일기나 출생 정보를 품을 수 있어 담지 않습니다.
 */
export interface CrashSummary {
  readonly errorType: string;
  readonly code?: string;
  readonly status?: number;
}

/** 형식이 이상한 code는 사용자 데이터를 실을 수 있어 버립니다. */
const SAFE_CODE = /^[a-z0-9_.]{1,64}$/;

/** `error`에서 안전한 값(타입 이름, problem code와 status)만 뽑습니다. */
export function crashSummaryOf(error: unknown): CrashSummary {
  if (error instanceof ProblemError) {
    return {
      errorType: error.name,
      status: error.status,
      ...(SAFE_CODE.test(error.code) && { code: error.code }),
    };
  }
  return { errorType: error instanceof Error ? error.name : typeof error };
}

/** 비정상 종료 보고(Crashlytics). 일기 본문, 출생 정보, 호칭은 어떤 경로로도 넘기지 않습니다(D64 ②). */
export interface CrashReporter {
  /** 정제된 요약을 보고합니다. `stack`은 원본 오류의 호출 기록입니다. */
  record(summary: CrashSummary, stack: string | undefined): void;
}
