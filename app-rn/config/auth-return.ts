import auth from './auth.json';

/** Android의 Apple 웹 로그인이 돌아올 App Link 경로(A80). server의 복귀 주소와 같습니다. */
export const APPLE_RETURN_PATH = '/auth/apple';

const GOOGLE_CLIENT_SUFFIX = '.apps.googleusercontent.com';

/** iOS에서 로그인 SDK가 앱으로 돌아올 때 쓰는 scheme: 카카오, LINE, Google 순서(A81). */
export const loginReturnSchemes = (bundleId: string): string[] => [
  `kakao${auth.KAKAO_NATIVE_APP_KEY}`,
  `line3rdp.${bundleId}`,
  `com.googleusercontent.apps.${auth.GOOGLE_IOS_CLIENT_ID.replace(GOOGLE_CLIENT_SUFFIX, '')}`,
];
