import { type ComponentType, createContext } from 'react';

import type { AppError } from '../api/app-error';

export interface BannerAdProps {
  /** 광고의 폭(화면 폭). 높이는 광고 네트워크가 정합니다. */
  width: number;
  onLoad: (height: number) => void;
  /** 광고가 없거나 불러오지 못했을 때. */
  onFail: () => void;
}

/** 그리면 광고를 불러오는 배너. 떼면 광고를 놓습니다. */
export type BannerAd = ComponentType<BannerAdProps>;

/** 배너 광고를 그리는 방법. 앱 뿌리에서 줍니다. 없으면 배너 자리도 없습니다. */
export const BannerAdContext = createContext<BannerAd | null>(null);

/** 보상형 광고를 보인 결과. 끝까지 봄, 보상 전에 닫음, 표시하지 못함입니다. */
export type RewardedResult =
  | { readonly kind: 'earned' }
  | { readonly kind: 'dismissed' }
  | { readonly kind: 'failed'; readonly error: AppError };

/** 불러온 보상형 광고. 한 번만 보일 수 있습니다. */
export interface RewardedAd {
  show(): Promise<RewardedResult>;
}

export interface RewardedAds {
  /** 광고를 불러옵니다. 볼 광고가 없으면 null입니다. `accountId`는 server가 보상을 줄 계정입니다. */
  load(accountId: string): Promise<RewardedAd | null>;
}
