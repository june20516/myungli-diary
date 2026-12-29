const RETURN_ERRORS = {
  user_cancelled_authorize: 'userCancelled',
  token_invalid: 'tokenInvalid',
  provider_unavailable: 'providerUnavailable',
  invalid_request: 'invalidRequest',
  server_error: 'serverError',
} as const;

/** Android의 Apple 웹 로그인이 실패로 돌아온 이유(S22). */
export type AppleWebFailureReason =
  | (typeof RETURN_ERRORS)[keyof typeof RETURN_ERRORS]
  /** 돌아온 `state`가 보낸 값과 다릅니다. 위조일 수 있어 교환 코드를 쓰지 않습니다. */
  | 'stateMismatch'
  /** 계약에 없는 이유. */
  | 'unknown';

/** 실패로 돌아왔습니다. server에는 아무것도 보내지 않습니다. */
export class AppleWebFailed extends Error {
  override readonly name = 'AppleWebFailed';
  constructor(readonly reason: AppleWebFailureReason) {
    super(reason);
  }
}

/** 계약 `AppleWebLoginRequest.exchangeCode`의 모양. */
const EXCHANGE_CODE = /^[A-Za-z0-9_-]{43}$/;

const isReturnError = (value: string): value is keyof typeof RETURN_ERRORS =>
  Object.hasOwn(RETURN_ERRORS, value);

/** 로그인 창에서 돌아온 주소의 교환 코드를 읽습니다. 실패로 돌아왔으면 `AppleWebFailed`를 던집니다. */
export function exchangeCodeOf(returned: string, sentState: string): string {
  const query = new URL(returned).searchParams;
  if (query.get('state') !== sentState) throw new AppleWebFailed('stateMismatch');
  const error = query.get('error');
  if (error !== null) {
    throw new AppleWebFailed(isReturnError(error) ? RETURN_ERRORS[error] : 'unknown');
  }
  const code = query.get('exchange');
  if (code === null || !EXCHANGE_CODE.test(code)) throw new AppleWebFailed('invalidRequest');
  return code;
}
