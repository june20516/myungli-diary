import { AppError, ProblemError, UnexpectedError } from '../api/app-error';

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
const SAFE_NAME = /^\w{1,64}$/;

/**
 * server가 보낸 계약 값이 앱 사전(glossary)에 없습니다. 화면은 그 값을 건너뛰고, 사전과 계약이 어긋났음을
 * 알도록 보고합니다. `termId`는 계약 enum 값(예: `tag.hwagae`)이라 개인 정보가 아닙니다.
 */
export class MissingDictionaryEntry extends Error {
  override readonly name = 'MissingDictionaryEntry';
  readonly termId: string;

  constructor(termId: string) {
    super();
    this.termId = termId;
  }
}

/** 외부 SDK의 실패. SDK의 설명 대신 우리가 정한 `code`(예: `ump.form`)만 보고합니다. */
export class SdkFailure extends Error {
  override readonly name: string = 'SdkFailure';
  constructor(readonly code: string) {
    super(code);
  }
}

/** `error`에서 안전한 값(타입 이름, problem code와 status)만 뽑습니다. */
export function crashSummaryOf(error: unknown): CrashSummary {
  if (error instanceof ProblemError) {
    return {
      errorType: error.name,
      status: error.status,
      ...(SAFE_CODE.test(error.code) && { code: error.code }),
    };
  }
  if (error instanceof MissingDictionaryEntry) {
    return { errorType: error.name, ...(SAFE_CODE.test(error.termId) && { code: error.termId }) };
  }
  if (error instanceof SdkFailure) {
    return { errorType: error.name, ...(SAFE_CODE.test(error.code) && { code: error.code }) };
  }
  if (!(error instanceof Error)) return { errorType: typeof error };
  return { errorType: SAFE_NAME.test(error.name) ? error.name : 'Error' };
}

/** 비정상 종료 보고(Crashlytics). 일기 본문, 출생 정보, 호칭은 어떤 경로로도 넘기지 않습니다(D64 ②). */
export interface CrashReporter {
  /** 정제된 요약을 보고합니다. `frames`는 `stackFramesOf`가 뽑은 호출 기록입니다. */
  record(summary: CrashSummary, frames: string): void;
  /** 뒤의 보고에 붙일 계정 id. UUID가 아니거나 null이면 지웁니다. */
  setUser(accountId: string | null): void;
  /** 뒤의 보고에 붙일 화면 이동 흔적. IA 화면 id가 아니면 남기지 않습니다. */
  breadcrumb(screenId: string): void;
}

/** 오류를 요약해 보고합니다. */
export const reportError = (reporter: CrashReporter, error: unknown): void => {
  reporter.record(crashSummaryOf(error), stackFramesOf(error));
};

/** 이미 분류된 실패(`AppError`)는 넘기고, 예상 밖 오류만 보고합니다. */
export function reportUnlessAppError(reporter: CrashReporter, error: unknown): void {
  if (error instanceof UnexpectedError) reportError(reporter, error.cause);
  else if (!(error instanceof AppError)) reportError(reporter, error);
}

/**
 * 화면 동작에서 난 예상 밖 오류(플랫폼 SDK 등)를 보고하고, 화면이 일반 오류로 알리도록 `UnexpectedError`로 바꿉니다.
 * `AppError`는 그대로 던집니다.
 */
export async function guardUnexpected<T>(
  reporter: CrashReporter,
  action: () => Promise<T>,
): Promise<T> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof AppError) throw error;
    reportError(reporter, error);
    throw new UnexpectedError(error);
  }
}

/**
 * 호출 기록에서 코드 위치만 뽑습니다. `Error.stack`의 앞에는 message가 있어 그대로 보내면 안 됩니다.
 */
export function stackFramesOf(error: unknown): string {
  if (!(error instanceof Error) || !error.stack) return '';
  const { message, stack } = error;
  const frames = stack.slice(stack.indexOf(message) + message.length);
  return frames
    .split('\n')
    .filter((line) => /^\s+at .+:\d+:\d+\)?$/.test(line))
    .join('\n');
}
