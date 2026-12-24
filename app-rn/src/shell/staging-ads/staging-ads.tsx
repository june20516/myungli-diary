import { useState } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

import { MockBanner, MockRewardedAd } from './mock-ads';
import { deliverStagingReward } from './staging-reward-delivery';

import { AppError, OfflineError } from '@/core/api/app-error';
import type { ApiClient } from '@/core/api/client';
import type { Clock } from '@/core/clock/clock';
import type { Ads, BannerAdProps, RewardedAd, RewardedResult } from '@/core/platform/ads';
import { type CrashReporter, reportError } from '@/core/platform/crash-reporter';

/** 모의 광고가 보내는 보상. */
const mockReward = { adUnit: 'staging-mock', item: 'insight' } as const;

/**
 * staging의 광고(D101). 실제 광고를 먼저 불러오고, 받지 못하면 같은 자리에 모의 광고를 보입니다. 연결이 끊긴 것은
 * 실제처럼 실패로 둡니다. 끝까지 본 것은 광고 네트워크 대신 앱이 server에 알립니다.
 */
export function createStagingAds(options: {
  real: Ads;
  api: ApiClient;
  clock: Clock;
  reporter: CrashReporter;
}): Ads {
  const { real, reporter } = options;
  /** 보이고 있는 모의 보상형 광고를 닫는 함수. */
  const showing = createStore<{ close: ((isEarned: boolean) => void) | null }>(() => ({
    close: null,
  }));

  const mockRewarded: RewardedAd = {
    show: () =>
      new Promise((resolve) => {
        showing.setState({
          close: (isEarned) => {
            showing.setState({ close: null });
            resolve(isEarned ? { kind: 'earned', reward: mockReward } : { kind: 'dismissed' });
          },
        });
      }),
  };

  /** 알리지 못해도 이어 갑니다. 권한이 오지 않으면 확인하는 시간이 지나 끝납니다. */
  const delivering = (ad: RewardedAd): RewardedAd => ({
    async show(): Promise<RewardedResult> {
      const result = await ad.show();
      if (result.kind === 'earned') {
        await deliverStagingReward(options, result.reward).catch((error: unknown) => {
          reportError(reporter, error);
        });
      }
      return result;
    },
  });

  return {
    Banner: function StagingBanner({ onFail, ...props }: BannerAdProps) {
      const [isMock, setIsMock] = useState(false);
      if (isMock) return <MockBanner {...props} />;
      return (
        <real.Banner
          {...props}
          onFail={(error) => {
            if (error instanceof OfflineError) onFail(error);
            else setIsMock(true);
          }}
        />
      );
    },
    rewarded: {
      async load(accountId) {
        const ad = await real.rewarded.load(accountId).catch((error: unknown) => {
          if (error instanceof AppError && !(error instanceof OfflineError)) return null;
          throw error;
        });
        return delivering(ad ?? mockRewarded);
      },
    },
    Overlay: function StagingAdOverlay() {
      const close = useStore(showing, (state) => state.close);
      return close && <MockRewardedAd onClose={close} />;
    },
  };
}
