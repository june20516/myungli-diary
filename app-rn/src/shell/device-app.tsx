import { nativeApplicationVersion, nativeBuildVersion } from 'expo-application';
import { getLocales } from 'expo-localization';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { AdsConsent } from 'react-native-google-mobile-ads';

import { deviceFlutterData } from '../../modules/flutter-data';

import { App } from './app';
import type { AppEnvironment } from './app-environment';
import { AppRoot } from './app-root';
import { createDeviceAds } from './device-ads';
import { StartFailure } from './start-failure';

import { TokenStore } from '@/core/api/token-store';
import { systemClock } from '@/core/clock/clock';
import { resolveAppLocale } from '@/core/l10n/app-locale';
import { appExtra } from '@/core/platform/app-extra';
import { reportError } from '@/core/platform/crash-reporter';
import { deviceTimezone } from '@/core/platform/device-timezone';
import type { FirebaseServices } from '@/core/platform/firebase-setup';
import { osShareSheet } from '@/core/platform/os-share';
import { createFirebasePush } from '@/core/platform/push';
import { createRevenueCatPurchases, revenueCatApiKey } from '@/core/platform/revenuecat-purchases';
import { buildWithUpdate, runningUpdateId } from '@/core/platform/running-update';
import { createUmpAdConsent } from '@/core/platform/ump-ad-consent';
import { importFlutterData } from '@/core/storage/flutter-import';
import { openAppDatabase } from '@/core/storage/open-app-database';
import { deviceSecureStore } from '@/core/storage/secure-store';
import { createDeviceSocialSdks } from '@/features/auth/data/device-social-sdks';
import { adFreeProductIdsFrom } from '@/features/purchase/model/purchase-labels';

/** 실제 기기의 앱. 기기 DB를 열고 Flutter 앱의 값을 이어받은 뒤 시작합니다. */
export function DeviceApp({ firebase }: { firebase: FirebaseServices }) {
  const [environment, setEnvironment] = useState<AppEnvironment | 'failed' | null>(null);
  useEffect(() => {
    openEnvironment(firebase).then(setEnvironment, (error: unknown) => {
      reportError(firebase.reporter, error);
      setEnvironment('failed');
    });
  }, [firebase]);

  if (environment === null) return null;
  if (environment === 'failed') {
    const { language } = resolveAppLocale(getLocales()[0], null);
    return (
      <AppRoot reporter={firebase.reporter} language={language}>
        <StartFailure />
      </AppRoot>
    );
  }
  return <App environment={environment} />;
}

/** 진입 계산의 재설치 확인보다 이어받기가 먼저입니다. 순서가 바뀌면 이어받을 로그인을 버립니다. */
export async function openEnvironment({
  reporter,
  appCheckToken,
}: FirebaseServices): Promise<AppEnvironment> {
  const database = await openAppDatabase();
  const secureStore = deviceSecureStore;
  await importFlutterData({ database, secureStore, flutter: deviceFlutterData(), reporter });
  const platform = Platform.OS === 'android' ? 'android' : 'ios';
  const adFreeProductIds = adFreeProductIdsFrom(appExtra.adFreeProductIds, 'http');
  return {
    baseUrl: appExtra.apiBaseUrl,
    appVersion: nativeApplicationVersion ?? '',
    stagingBuild: appExtra.isStaging
      ? buildWithUpdate(nativeBuildVersion ?? '', runningUpdateId())
      : null,
    database,
    secureStore,
    tokens: new TokenStore(secureStore),
    clock: systemClock,
    reporter,
    appCheckToken,
    push: createFirebasePush(reporter),
    adConsent: createUmpAdConsent({
      ump: AdsConsent,
      platform,
      reporter,
    }),
    createAds: (api) => createDeviceAds({ api, clock: systemClock, reporter }),
    purchases: createRevenueCatPurchases({
      apiKey: revenueCatApiKey(platform),
      productIds: adFreeProductIds,
    }),
    adFreeProductIds,
    shareSheet: osShareSheet,
    socialSdks: createDeviceSocialSdks(appExtra),
    device: { timezone: deviceTimezone },
  };
}
