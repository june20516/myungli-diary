import { Platform } from 'react-native';

import type * as stagingAds from './staging-ads/staging-ads';

import type { ApiClient } from '@/core/api/client';
import type { Clock } from '@/core/clock/clock';
import { createAdMobAds } from '@/core/platform/admob-ads';
import type { Ads } from '@/core/platform/ads';
import type { CrashReporter } from '@/core/platform/crash-reporter';

/** 실제 기기의 광고. */
export function createDeviceAds(options: {
  api: ApiClient;
  clock: Clock;
  reporter: CrashReporter;
}): Ads {
  // 이 값은 `metro.config.js`가 빌드 환경에 맞춰 정하고, 번들에는 글자 그대로 들어갑니다.
  const isStaging = process.env.EXPO_PUBLIC_STAGING_ADS === 'true';
  const real = createAdMobAds({
    platform: Platform.OS === 'android' ? 'android' : 'ios',
    isTest: __DEV__,
    reportsAll: isStaging,
    reporter: options.reporter,
  });
  // 모의 광고와 staging 보상 경로는 prod 번들에서 통째로 빠집니다(D101 ②). import로 바꾸면 함께 실립니다.
  if (process.env.EXPO_PUBLIC_STAGING_ADS === 'true') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { createStagingAds } = require('./staging-ads/staging-ads') as typeof stagingAds;
    return createStagingAds({ ...options, real });
  }
  return real;
}
