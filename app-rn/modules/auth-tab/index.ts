import { requireNativeModule } from 'expo';

/**
 * Android의 웹 로그인 창(Auth Tab). 지원하지 않는 브라우저면 Custom Tab으로 열리고, 그때는 App Link로 돌아옵니다.
 * 돌아올 주소의 host는 `with-auth-tab-callback`이 manifest에 적은 것과 같아야 합니다.
 */
export interface AuthTab {
  /** `https://<returnHost><returnPath>`로 돌아온 주소 전체. 사용자가 닫으면 code가 `ERR_CANCELED`인 오류입니다. */
  open(url: string, returnHost: string, returnPath: string): Promise<string>;
}

export const deviceAuthTab = (): AuthTab => requireNativeModule<AuthTab>('AuthTab');
