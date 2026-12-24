import { useEffect } from 'react';
import { View } from 'react-native';

import { UnexpectedError } from '@/core/api/app-error';
import type { RewardedAdResult } from '@/core/api/fake/scenario';
import type { Ads, BannerAdProps, RewardedAds, RewardedResult } from '@/core/platform/ads';

export const DEV_BANNER_HEIGHT = 50;

/** 광고 대역. 배너는 빈 자리이고, 보상형 광고는 화면을 띄우지 않고 시나리오가 정한 결과를 바로 줍니다. */
export const createDevAds = (result: RewardedAdResult): Ads => ({
  Banner: DevBanner,
  rewarded: createDevRewardedAds(result),
});

function DevBanner({ width, onLoad }: BannerAdProps) {
  useEffect(() => {
    onLoad(DEV_BANNER_HEIGHT);
    // 처음 한 번만 알립니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <View testID="dev-banner" style={{ width, height: DEV_BANNER_HEIGHT }} />;
}

function createDevRewardedAds(result: RewardedAdResult): RewardedAds {
  if (result === 'unavailable') return { load: () => Promise.resolve(null) };
  const shown = resultOf(result);
  return { load: () => Promise.resolve({ show: () => Promise.resolve(shown) }) };
}

function resultOf(result: Exclude<RewardedAdResult, 'unavailable'>): RewardedResult {
  switch (result) {
    case 'earned':
      return { kind: 'earned', reward: { adUnit: 'dev', item: 'insight' } };
    case 'dismissed':
      return { kind: 'dismissed' };
    case 'failed':
      return {
        kind: 'failed',
        error: new UnexpectedError(new Error('광고 대역의 표시 실패')),
      };
  }
}

/** 볼 광고가 늘 없는 광고. */
export const noAds: Ads = {
  Banner: function NoBanner({ onFail }: BannerAdProps) {
    useEffect(() => {
      onFail(null);
      // 처음 한 번만 알립니다.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return null;
  },
  rewarded: createDevRewardedAds('unavailable'),
};
