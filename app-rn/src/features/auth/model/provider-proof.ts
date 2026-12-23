/**
 * 제공자 인증 한 번의 결과이고, server에 보낼 증명입니다(A84).
 * `nonce`는 원문입니다. 제공자에게는 해시를 보냅니다. 증명은 기록하지 않습니다(D64).
 */
export type ProviderProof =
  | {
      readonly provider: 'kakao' | 'line' | 'google';
      readonly idToken: string;
      readonly nonce: string;
    }
  /** iOS의 Apple 로그인. */
  | {
      readonly provider: 'apple';
      readonly idToken: string;
      readonly authorizationCode: string;
      readonly nonce: string;
    }
  /** Android의 Apple 웹 흐름. 교환 코드는 2분 동안 한 번만 쓸 수 있습니다. */
  | { readonly provider: 'apple'; readonly exchangeCode: string; readonly nonce: string };
