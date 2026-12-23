import type { DevSession } from './dev-session';
import { createDevSocialSdks } from './dev-social-sdks';

import type { PushMessaging } from '@/core/platform/push';
import type { AppEnvironment } from '@/shell/app-environment';

/** fixture가 전제하는 앱 버전. 권장 버전(1.0.1)과 강제 업데이트(99.0.0) 시나리오가 이 값에 맞춰 있습니다. */
const FIXTURE_APP_VERSION = '1.0.0';

/** 시나리오로 도는 앱의 환경. Firebase, 스토어, 광고에는 붙지 않습니다. */
export const devEnvironmentOf = (session: DevSession, baseUrl: string): AppEnvironment => ({
  baseUrl,
  appVersion: FIXTURE_APP_VERSION,
  send: session.send,
  database: session.database,
  tokens: session.tokens,
  clock: session.clock,
  reporter: { record: ignore, setUser: ignore, breadcrumb: ignore },
  appCheckToken: () => Promise.resolve(null),
  push: createDevPush(),
  device: session.device,
  socialSdks: createDevSocialSdks(),
  adConsent: { gather: () => Promise.resolve('personalized') },
});

const ignore = () => undefined;

/** 물으면 허락하는 알림. 실제로 받지는 않습니다. */
function createDevPush(): PushMessaging {
  let isGranted = false;
  return {
    requestPermission: () => {
      isGranted = true;
      return Promise.resolve(true);
    },
    hasPermission: () => Promise.resolve(isGranted),
    token: () => Promise.resolve('dev-push-token'),
    deleteToken: () => Promise.resolve(),
    onTokenRefresh: () => ignore,
    initialOpen: () => Promise.resolve(null),
    onOpen: () => ignore,
  };
}
