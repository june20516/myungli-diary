import { initializeKakaoSDK } from '@react-native-kakao/core';
import { login as loginKakao, logout as logoutKakao } from '@react-native-kakao/user';
import { signInAsync } from 'expo-apple-authentication';

import { APPLE_RETURN_PATH } from '../../../../config/auth-return';
import auth from '../../../../config/auth.json';
import { deviceAuthTab } from '../../../../modules/auth-tab';
import { deviceGoogleId } from '../../../../modules/google-id';
import { deviceLineLogin } from '../../../../modules/line-login';
import { AppleWebFailed } from '../model/apple-web-return';
import { type SocialSdks, SocialSignInCancelled } from '../model/social-sdks';

/** 사용자가 닫았을 때 SDK마다 주는 오류 코드. 카카오, 우리 모듈, Apple 순서입니다. */
const CANCELLED_CODES: readonly unknown[] = ['Cancelled', 'ERR_CANCELED', 'ERR_REQUEST_CANCELED'];

const isCancelled = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && CANCELLED_CODES.includes(error.code);

/** SDK의 취소 오류를 하나로 모읍니다. */
async function signingIn<T>(signIn: () => Promise<T>): Promise<T> {
  try {
    return await signIn();
  } catch (error) {
    throw isCancelled(error) ? new SocialSignInCancelled() : error;
  }
}

/** SDK가 기기에 남긴 제공자 로그인을 지웁니다. 기다리지 않고, 지우지 못해도 로그인은 이어 갑니다(A82). */
function forget(signOut: () => Promise<void>): void {
  signOut().catch(() => undefined);
}

/** 실제 기기의 제공자 SDK. `appLinkHost`와 `appleRedirectUri`는 붙는 환경(staging, prod)마다 다릅니다. */
export function createDeviceSocialSdks(environment: {
  appLinkHost: string;
  appleRedirectUri: string;
}): SocialSdks {
  return {
    kakao: (nonce) =>
      signingIn(async () => {
        await initializeKakaoSDK(auth.KAKAO_NATIVE_APP_KEY);
        // 카카오톡이 없거나 카카오톡 로그인이 실패하면 모듈이 카카오 계정 로그인으로 넘어갑니다.
        const { idToken } = await loginKakao({ nonce });
        forget(logoutKakao);
        return idToken ?? null;
      }),

    line: (nonce) =>
      signingIn(async () => {
        const line = deviceLineLogin();
        const idToken = await line.signIn({ channelId: auth.LINE_CHANNEL_ID, nonce });
        forget(() => line.signOut());
        return idToken;
      }),

    google: (nonce) =>
      signingIn(async () => {
        const google = deviceGoogleId();
        const idToken = await google.signIn({
          serverClientId: auth.GOOGLE_SERVER_CLIENT_ID,
          iosClientId: auth.GOOGLE_IOS_CLIENT_ID,
          nonce,
        });
        forget(() => google.signOut());
        return idToken;
      }),

    appleNative: (nonce) =>
      signingIn(async () => {
        const { identityToken, authorizationCode } = await signInAsync({ nonce });
        return { idToken: identityToken, authorizationCode };
      }),

    async openAppleWeb(query) {
      const url = new URL('https://appleid.apple.com/auth/authorize');
      // `scope`는 보내지 않습니다. 이메일과 이름을 받지 않습니다(D82 ④).
      url.search = new URLSearchParams({
        client_id: auth.APPLE_SERVICES_ID,
        redirect_uri: environment.appleRedirectUri,
        response_mode: 'form_post',
        response_type: 'code id_token',
        ...query,
      }).toString();
      try {
        return await deviceAuthTab().open(url.href, environment.appLinkHost, APPLE_RETURN_PATH);
      } catch (error) {
        // 탭을 닫은 것은 Apple 화면에서 취소를 누른 것과 같이 안내합니다.
        throw isCancelled(error) ? new AppleWebFailed('userCancelled') : error;
      }
    },
  };
}
