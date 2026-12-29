import { getApp } from '@react-native-firebase/app';
import {
  type AppCheck,
  getToken,
  initializeAppCheck,
  ReactNativeFirebaseAppCheckProvider,
} from '@react-native-firebase/app-check';

import { type CrashReporter, reportError } from './crash-reporter';

/** 토큰을 기다리는 시간. */
export const APP_CHECK_TIMEOUT_MS = 3_000;

/**
 * App Check를 켜고, 토큰을 읽는 함수를 돌려줍니다.
 *
 * `debugToken`이 있으면 debug provider, 없으면 기기 증명(Play Integrity, DeviceCheck)입니다.
 * 토큰을 받지 못하면 null입니다. 요청은 토큰 없이 나가고, 막을지는 server가 정합니다(#657).
 */
export function createAppCheckTokenSource(
  debugToken: string | undefined,
  reporter: CrashReporter,
): () => Promise<string | null> {
  let appCheck: AppCheck;
  try {
    appCheck = startAppCheck(debugToken);
  } catch (error) {
    reportError(reporter, error);
    return () => Promise.resolve(null);
  }
  return async () => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<null>((resolve) => {
      timer = setTimeout(() => {
        resolve(null);
      }, APP_CHECK_TIMEOUT_MS);
    });
    const token = getToken(appCheck).then(
      (result) => result.token || null,
      () => null,
    );
    try {
      return await Promise.race([token, timeout]);
    } finally {
      clearTimeout(timer);
    }
  };
}

function startAppCheck(debugToken: string | undefined): AppCheck {
  const provider = new ReactNativeFirebaseAppCheckProvider();
  provider.configure(
    debugToken
      ? { android: { provider: 'debug', debugToken }, apple: { provider: 'debug', debugToken } }
      : { android: { provider: 'playIntegrity' }, apple: { provider: 'deviceCheck' } },
  );
  return initializeAppCheck(getApp(), { provider, isTokenAutoRefreshEnabled: true });
}
