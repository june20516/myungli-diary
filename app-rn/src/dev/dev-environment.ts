import { nativeBuildVersion } from 'expo-application';

import type { DevSession } from './dev-session';
import { createDevSocialSdks } from './dev-social-sdks';

import { UnexpectedError } from '@/core/api/app-error';
import type { RewardedAdResult } from '@/core/api/fake/scenario';
import type { RewardedAds, RewardedResult } from '@/core/platform/ads';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import type { PushMessaging } from '@/core/platform/push';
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
  rewardedAds: createDevRewardedAds(session.rewardedAd),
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

/** 화면을 띄우지 않고 시나리오가 정한 결과를 바로 주는 보상형 광고. */
export function createDevRewardedAds(result: RewardedAdResult): RewardedAds {
  if (result === 'unavailable') return { load: () => Promise.resolve(null) };
  const shown: RewardedResult =
    result === 'failed'
      ? { kind: 'failed', error: new UnexpectedError(new Error('광고 대역의 표시 실패')) }
      : { kind: result };
  return { load: () => Promise.resolve({ show: () => Promise.resolve(shown) }) };
}
