import { nativeBuildVersion } from 'expo-application';

import { createDevPurchases } from './dev-purchases';
import type { DevSession } from './dev-session';
import { createDevSocialSdks } from './dev-social-sdks';

import type { CrashReporter } from '@/core/platform/crash-reporter';
import type { PushMessaging } from '@/core/platform/push';
import { adFreeProductIdsFrom } from '@/features/purchase/model/purchase-labels';
import type { AppEnvironment } from '@/shell/app-environment';

const ignore = () => undefined;

/** 시험에서 난 오류는 보고하지 않습니다. */
export const SILENT_REPORTER: CrashReporter = {
  record: ignore,
  setUser: ignore,
  breadcrumb: ignore,
};

/** 시나리오로 도는 앱의 환경. 소셜 로그인, 푸시, 광고, 오류 보고는 대역입니다. */
export const devEnvironmentOf = (session: DevSession, baseUrl: string): AppEnvironment => ({
  baseUrl,
  appVersion: session.appVersion,
  stagingBuild: nativeBuildVersion ?? '',
  updateId: null,
  send: session.send,
  database: session.database,
  secureStore: session.secureStore,
  tokens: session.tokens,
  clock: session.clock,
  reporter: SILENT_REPORTER,
  appCheckToken: session.appCheckToken,
  push: createDevPush(),
  device: session.device,
  socialSdks: createDevSocialSdks(),
  createAds: session.createAds,
  purchases: createDevPurchases(session.products && { products: session.products }),
  adFreeProductIds: adFreeProductIdsFrom('', 'fake'),
  shareSheet: { sharePng: () => Promise.resolve() },
  adConsent: { gather: () => Promise.resolve('personalized') },
});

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
