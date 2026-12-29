import type { PurchaseFailure } from "./port.ts";

/** 토스 인앱 결제 오류 코드(공식 문서 "일회성 결제 요청하기", 2026-12-29). */
const REASONS: Readonly<Record<string, PurchaseFailure>> = {
  USER_CANCELED: "canceled",
  PAYMENT_PENDING: "pending",
  PRODUCT_NOT_GRANTED_BY_PARTNER: "not-granted",
  TOSS_SERVER_VERIFICATION_FAILED: "not-granted",
  APP_MARKET_VERIFICATION_FAILED: "store-verification",
  INVALID_USER_ENVIRONMENT: "unsupported-environment",
  KOREAN_ACCOUNT_ONLY: "unsupported-environment",
};

function errorCode(error: unknown): string | null {
  if (typeof error !== "object" || error === null) return null;
  // 문서는 errorCode, SDK 3.x 코드는 code를 씁니다.
  const code = "code" in error ? error.code : "errorCode" in error ? error.errorCode : null;
  return typeof code === "string" ? code : null;
}

/** 모르는 오류는 결제됐을 수도 있는 것으로 봅니다. */
export function purchaseFailure(error: unknown): PurchaseFailure {
  const code = errorCode(error);
  return code !== null && Object.hasOwn(REASONS, code) ? (REASONS[code] ?? "unknown") : "unknown";
}
