import { appExtra } from '@/core/platform/app-extra';
import { startFirebase } from '@/core/platform/firebase-setup';
import { keepNativeSplash } from '@/core/platform/native-splash';
import type * as devApp from '@/dev/dev-app';
import { DeviceApp } from '@/shell/device-app';

keepNativeSplash();

// 시작하다 난 오류도 보고하도록 화면을 그리기 전에 켭니다.
const firebase = appExtra.devSession ? null : startFirebase();

export default function RootLayout() {
  // 출시 번들은 `__DEV__`가 false라 이 갈래와 `src/dev/`가 통째로 빠집니다. import로 바꾸면 함께 실립니다.
  if (__DEV__ && appExtra.devSession) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { DevApp } = require('@/dev/dev-app') as typeof devApp;
    return <DevApp options={appExtra.devSession} />;
  }
  return firebase && <DeviceApp firebase={firebase} />;
}
