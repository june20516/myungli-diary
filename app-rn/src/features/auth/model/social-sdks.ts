/** 사용자가 제공자의 로그인 창을 닫았습니다. */
export class SocialSignInCancelled extends Error {
  override readonly name = 'SocialSignInCancelled';
}

/**
 * 제공자 SDK. 로그인 창을 띄우고 받은 값을 그대로 돌려주기만 합니다. 실제 기기와 시나리오 앱이 다르게 줍니다.
 *
 * `nonce`는 제공자에게 보낼 해시입니다. 사용자가 닫으면 `SocialSignInCancelled`를 던집니다.
 */
export interface SocialSdks {
  readonly kakao: (nonce: string) => Promise<string | null>;
  readonly line: (nonce: string) => Promise<string | null>;
  readonly google: (nonce: string) => Promise<string | null>;
  /** iOS만 씁니다. */
  readonly appleNative: (
    nonce: string,
  ) => Promise<{ idToken: string | null; authorizationCode: string | null }>;
  /** Android만 씁니다. 로그인 창을 열고, 앱으로 돌아온 주소를 돌려줍니다. */
  readonly openAppleWeb: (query: Readonly<Record<string, string>>) => Promise<string>;
}
