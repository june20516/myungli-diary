import { type ComponentType, createContext } from 'react';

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
