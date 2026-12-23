import type { AdsConsentStatus } from 'react-native-google-mobile-ads';

import type { AdConsent, AdConsentResult } from './ad-consent';
import { untilActive } from './app-activity';
import { type CrashReporter, reportError, SdkFailure } from './crash-reporter';
import { isTrackingAuthorized } from './tracking-authorization';

/** 동의 정보를 기다리는 시간. 넘으면 앱을 막지 않고 비맞춤 광고로 엽니다(AQ4-A1). */
export const UPDATE_TIMEOUT_MS = 5_000;

/** UMP 실패. SDK의 설명은 보고하지 않고 어느 단계였는지만 남깁니다(D64 ②, D157 ①). */
class UmpFailure extends SdkFailure {
  override readonly name = 'UmpFailure';
}

/** `react-native-google-mobile-ads`의 `AdsConsent` 가운데 쓰는 것. */
interface UmpSdk {
  requestInfoUpdate(): Promise<{ status: `${AdsConsentStatus}` }>;
  loadAndShowConsentFormIfRequired(): Promise<{ status: `${AdsConsentStatus}` }>;
}

/**
 * 실제 광고 동의(UMP, D53 ④, D157 ①). 동의가 필요한 지역이면 SDK가 동의 창을 띄웁니다.
 *
 * iOS는 동의 창이 ATT까지 묻습니다(A101). 광고 요청에 쓰는 동의 값은 광고 SDK가 직접 읽으므로, 여기서 고른 값을 알 수
 * 없는 지역은 비맞춤으로 봅니다.
 */
export function createUmpAdConsent(options: {
  ump: UmpSdk;
  platform: 'ios' | 'android';
  reporter: CrashReporter;
}): AdConsent {
  const { ump, platform, reporter } = options;

  async function gather(beforeWindow?: () => Promise<void>): Promise<AdConsentResult> {
    const { status } = await updatedInfo(ump);
    // ATT 창은 앱이 앞에 있을 때만 뜹니다.
    if (platform === 'ios') await untilActive();
    if (status === 'REQUIRED') await beforeWindow?.();
    const after = await ump.loadAndShowConsentFormIfRequired().catch(() => {
      throw new UmpFailure('ump.form');
    });
    if (after.status !== 'NOT_REQUIRED') return 'nonPersonalized';
    const isAllowed = platform === 'android' || (await isTrackingAuthorized());
    return isAllowed ? 'personalized' : 'nonPersonalized';
  }

  return {
    async gather({ beforeWindow } = {}) {
      try {
        return await gather(beforeWindow);
      } catch (error) {
        reportError(reporter, error);
        return 'nonPersonalized';
      }
    },
  };
}

async function updatedInfo(ump: UmpSdk) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new UmpFailure('ump.update.timeout'));
    }, UPDATE_TIMEOUT_MS);
  });
  const update = ump.requestInfoUpdate().catch(() => {
    throw new UmpFailure('ump.update');
  });
  try {
    return await Promise.race([update, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
