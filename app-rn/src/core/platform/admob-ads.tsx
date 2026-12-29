import { useEffect, useEffectEvent, useState } from 'react';
import mobileAds, {
  type AdErrorPayload,
  AdEventType,
  AdsConsent,
  BannerAd,
  BannerAdSize,
  RewardedAd as SdkRewardedAd,
  RewardedAdEventType,
} from 'react-native-google-mobile-ads';

import { type AppError, OfflineError, UnexpectedError } from '../api/app-error';

import { type AdFormat, adUnitId } from './admob-units';
import type { AdReward, Ads, BannerAdProps, RewardedResult } from './ads';
import { type CrashReporter, reportError, SdkFailure } from './crash-reporter';

/** SDK가 성공도 실패도 알리지 않는 일이 있어, 배너는 이만큼 기다리고 실패로 봅니다(#1345). */
export const BANNER_TIMEOUT_MS = 30_000;

type LoadError = Error & Partial<AdErrorPayload>;

/**
 * 실제 광고(AdMob, A99).
 *
 * 처음 부를 때 동의 정보를 새로 받고 SDK를 켭니다. 동의 정보를 받지 않은 실행에서는 SDK가 광고를 요청하지 않고
 * 아무것도 알리지 않았습니다(#1345).
 */
export function createAdMobAds(options: {
  platform: 'ios' | 'android';
  /** 테스트 광고 단위를 쓸지(개발 빌드). */
  isTest: boolean;
  /** 볼 광고가 없는 것과 연결 오류까지 모두 보고할지(staging). */
  reportsAll: boolean;
  reporter: CrashReporter;
}): Ads {
  const { platform, isTest, reportsAll, reporter } = options;
  const unitIdOf = (format: AdFormat) => adUnitId(format, { platform, isTest });
  let consentUpdated: Promise<void> | undefined;
  let initialized: Promise<unknown> | undefined;

  /** 광고를 요청해도 되는지. SDK를 켜지 못하면 다음에 다시 켭니다. */
  async function canRequestAds(): Promise<boolean> {
    // 받지 못하면 지난 실행의 동의 상태로 정합니다.
    consentUpdated ??= AdsConsent.requestInfoUpdate().then(ignore, ignore);
    await consentUpdated;
    try {
      initialized ??= mobileAds().initialize();
      await initialized;
      return (await AdsConsent.getConsentInfo()).canRequestAds;
    } catch {
      initialized = undefined;
      reportError(reporter, new SdkFailure('ads.initialize'));
      return false;
    }
  }

  /**
   * 불러오지 못한 까닭을 남기고, 부른 쪽이 알 것만 돌려줍니다. 연결 오류가 아니면 볼 광고가 없는 것과 같습니다.
   *
   * 콘솔에는 늘 남깁니다. 기기를 연결해 까닭을 볼 때 쓰고, SDK의 설명에는 사용자 정보가 없습니다(#741, #1345).
   */
  function loadFailed(format: AdFormat, reason: string, message = ''): AppError | null {
    // eslint-disable-next-line no-console
    console.info(`AdMob 불러오기 실패 ${format} ${reason}: ${message}`);
    const isOffline = reason === 'network-error';
    const isExpected = isOffline || reason === 'no-fill';
    if (reportsAll || !isExpected) {
      reportError(reporter, new SdkFailure(`ads.${format}.${reason.replaceAll('-', '_')}`));
    }
    return isOffline ? new OfflineError() : null;
  }

  function Banner({ width, onLoad, onFail }: BannerAdProps) {
    const [step, setStep] = useState<'preparing' | 'loading' | 'loaded'>('preparing');
    const fail = useEffectEvent(onFail);

    useEffect(() => {
      let isGone = false;
      void canRequestAds().then((canRequest) => {
        if (isGone) return;
        if (canRequest) setStep('loading');
        else fail(null);
      });
      return () => {
        isGone = true;
      };
    }, []);

    useEffect(() => {
      if (step !== 'loading') return;
      const timer = setTimeout(() => {
        fail(loadFailed('banner', 'no-response'));
      }, BANNER_TIMEOUT_MS);
      return () => {
        clearTimeout(timer);
      };
    }, [step]);

    if (step === 'preparing') return null;
    return (
      <BannerAd
        unitId={unitIdOf('banner')}
        // 큰 고정형은 탭 바와 함께 화면 아래를 너무 가립니다(F-033). Android는 `patches/`가 이 크기를 되살립니다.
        // eslint-disable-next-line @typescript-eslint/no-deprecated
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        width={width}
        onAdLoaded={({ height }) => {
          setStep('loaded');
          onLoad(height);
        }}
        onAdFailedToLoad={(error: LoadError) => {
          // SDK가 때마다 새 광고로 바꾸다 실패해도 보이던 광고는 남습니다(#1820).
          if (step === 'loaded') return;
          onFail(loadFailed('banner', reasonOf(error), error.message));
        }}
      />
    );
  }

  return {
    Banner,
    rewarded: {
      async load(accountId) {
        if (!(await canRequestAds())) return null;
        const unitId = unitIdOf('rewarded');
        const ad = SdkRewardedAd.createForAdRequest(unitId, {
          serverSideVerificationOptions: { userId: accountId },
        });
        const failure = await loadRewarded(ad);
        if (!failure) return { show: () => showRewarded(ad, unitId) };
        ad.destroy();
        const error = loadFailed('rewarded', reasonOf(failure), failure.message);
        if (error) throw error;
        return null;
      },
    },
  };
}

const ignore = () => undefined;

const reasonOf = ({ reason = 'unknown' }: LoadError): string => reason;

/** 광고를 불러옵니다. 불러오지 못하면 그 오류를 돌려줍니다. */
const loadRewarded = (ad: SdkRewardedAd): Promise<LoadError | null> =>
  new Promise((resolve) => {
    ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
      resolve(null);
    });
    ad.addAdEventListener(AdEventType.ERROR, resolve);
    ad.load();
  });

/** 광고를 보이고, 닫히면 결과를 줍니다. */
async function showRewarded(ad: SdkRewardedAd, adUnit: string): Promise<RewardedResult> {
  const result = await new Promise<RewardedResult>((resolve) => {
    let reward: AdReward | null = null;
    const fail = (error: unknown) => {
      resolve({ kind: 'failed', error: new UnexpectedError(error) });
    };
    ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, ({ type }) => {
      reward = { adUnit, item: type };
    });
    ad.addAdEventListener(AdEventType.CLOSED, () => {
      resolve(reward ? { kind: 'earned', reward } : { kind: 'dismissed' });
    });
    ad.addAdEventListener(AdEventType.ERROR, fail);
    ad.show().catch(fail);
  });
  ad.destroy();
  return result;
}
