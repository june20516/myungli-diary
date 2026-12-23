import { requireNativeModule } from 'expo';

/**
 * Google 로그인. 무료 공개 모듈은 nonce를 넘기지 못해 직접 만들었습니다(계획 1-5).
 * 이메일과 프로필은 요청하지 않습니다(D82 ④).
 */
export interface GoogleId {
  /** id_token을 돌려줍니다. 사용자가 닫으면 code가 `ERR_CANCELED`인 오류입니다. */
  signIn(options: {
    /** server가 id_token의 `aud`로 확인하는 웹 client id. */
    readonly serverClientId: string;
    /** iOS만 씁니다. */
    readonly iosClientId: string;
    readonly nonce: string;
  }): Promise<string | null>;
  /** SDK가 기기에 남긴 로그인을 지웁니다. */
  signOut(): Promise<void>;
}

export const deviceGoogleId = (): GoogleId => requireNativeModule<GoogleId>('GoogleId');
