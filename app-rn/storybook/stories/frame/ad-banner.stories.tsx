import { type ReactNode, useEffect } from 'react';
import { View } from 'react-native';

import { noop, story } from '../../story';

import { OverStripes } from './over-stripes';

import { type BannerAd, BannerAdContext } from '@/core/platform/ads';
import { BottomBar } from '@/design/components/frame/bottom-bar';
import { MotionPrefsOverride } from '@/design/interaction/motion-prefs';

export default { title: '화면 틀/ad-banner (하단 틀 안)' };

const AD_HEIGHT = 50;

/** 곧바로 오는 광고. Widgetbook의 가짜 광고처럼 투명합니다. */
const LoadedAd: BannerAd = ({ onLoad }) => {
  useEffect(() => {
    onLoad(AD_HEIGHT);
  }, [onLoad]);
  return <View style={{ width: '100%', height: AD_HEIGHT }} />;
};

/** 채울 광고가 없음. */
const NoFillAd: BannerAd = ({ onFail }) => {
  useEffect(() => {
    onFail(null);
  }, [onFail]);
  return null;
};

const Bottom = ({ ad = LoadedAd, canShowAds = true }: { ad?: BannerAd; canShowAds?: boolean }) => (
  <BannerAdContext value={ad}>
    <OverStripes>
      <BottomBar selected="today" onSelect={noop} hasAdSlot canShowAds={canShowAds} />
    </OverStripes>
  </BannerAdContext>
);

const Opaque = ({ children }: { children: ReactNode }) => (
  <MotionPrefsOverride prefs={{ reduceTransparency: true }}>{children}</MotionPrefsOverride>
);

export const Loaded = story('loaded', () => <Bottom />);
export const LoadedOpaque = story('loaded · 투명도 줄이기', () => (
  <Opaque>
    <Bottom />
  </Opaque>
));
export const NoFill = story('noFill (자리 없음)', () => <Bottom ad={NoFillAd} />);
export const AdFree = story('adFree (숨김)', () => <Bottom canShowAds={false} />);
export const NoConsent = story('noConsent (숨김)', () => <Bottom canShowAds={false} />);
