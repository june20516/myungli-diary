import { requireNativeModule } from 'expo';

/** LINE 로그인. 공개 모듈은 nonce를 받지 않아 직접 만들었습니다(계획 1-5). `openid`만 요청합니다(D82 ④). */
export interface LineLogin {
  /** id_token을 돌려줍니다. 사용자가 닫으면 code가 `ERR_CANCELED`인 오류입니다. */
  signIn(options: { readonly channelId: string; readonly nonce: string }): Promise<string | null>;
  /** SDK가 기기에 남긴 로그인을 지웁니다. */
  signOut(): Promise<void>;
}

export const deviceLineLogin = (): LineLogin => requireNativeModule<LineLogin>('LineLogin');
