import { createContext, type ReactNode, use } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

import { scaleForAndroid } from '../../../modules/text-scale';

/**
 * 기기 글자 설정을 따를지. `max`는 가장 크게 키울 배율입니다. `like`는 그 크기의 글자와 같은 배율로 키웁니다.
 * Android는 크기마다 배율이 달라, 글 안의 그림이 옆 글자와 같이 커지려면 필요합니다.
 */
export type ScalesWithText = boolean | { max?: number; like?: number };

/** 토큰의 크기를 받아 기기 글자 설정을 곱한 크기를 줍니다. */
export type TextScaler = (size: number) => number;

const TextScaleLimitContext = createContext(Infinity);

/** 안의 모든 글이 기기 글자 설정을 `max`배까지만 따르게 합니다. 폭이 고정된 묶음이 씁니다. */
export const TextScaleLimit = ({ max, children }: { max: number; children: ReactNode }) => (
  <TextScaleLimitContext value={max}>{children}</TextScaleLimitContext>
);

/**
 * 안의 모든 글과 아이콘이 기기 글자 설정을 따르지 않게 합니다. 어느 기기에서나 같아야 하는 그림(공유 이미지)이
 * 씁니다.
 */
export const FixedTextScale = ({ children }: { children: ReactNode }) => (
  <FixedTextScaleContext value>{children}</FixedTextScaleContext>
);
const FixedTextScaleContext = createContext(false);

export function useTextScaler(scalesWithText: ScalesWithText = true): TextScaler {
  const { fontScale } = useWindowDimensions();
  const limit = use(TextScaleLimitContext);
  const isFixed = use(FixedTextScaleContext);
  const { max: ownMax = Infinity, like } = typeof scalesWithText === 'object' ? scalesWithText : {};
  const max = Math.min(ownMax, limit);
  if (isFixed || scalesWithText === false) return (size) => size;
  const scale = scalerOf(fontScale);
  if (like !== undefined) return (size) => size * Math.min(scale(like) / like, max);
  return (size) => Math.min(scale(size), size * max);
}

function scalerOf(fontScale: number): TextScaler {
  if (fontScale === 1) return (size) => size;
  if (Platform.OS === 'android' && scaleForAndroid) return scaleForAndroid;
  const scale = Platform.OS === 'ios' ? iosScaleOf(fontScale) : fontScale;
  return (size) => size * scale;
}

/**
 * iOS 손쉬운 사용 크기의 배율. RN은 Apple이 안내하는 본문 크기(28~53)보다 크게 잡으므로(1.786~3.571) 본문 크기의
 * 비율로 바꿉니다. 원래 앱과 같은 값입니다.
 */
const iosAccessibilityScales = [
  { reactNative: 1.786, body: 28 },
  { reactNative: 2.143, body: 33 },
  { reactNative: 2.643, body: 40 },
  { reactNative: 3.143, body: 47 },
  { reactNative: 3.571, body: 53 },
];
const IOS_DEFAULT_BODY = 17;

export function iosScaleOf(fontScale: number): number {
  const known = iosAccessibilityScales.find(
    ({ reactNative }) => Math.abs(reactNative - fontScale) < 0.001,
  );
  return known ? known.body / IOS_DEFAULT_BODY : fontScale;
}
