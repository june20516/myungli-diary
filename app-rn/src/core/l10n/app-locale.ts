import type { Locale } from 'expo-localization';

import type { components } from '../api/gen/schema';

import type { AppLanguage } from './messages';

type ProfileLanguage = components['schemas']['Language'];

/** 앱의 언어와 기기 지역. 지역은 앱 언어를 바꿔도 기기 값을 따릅니다. */
export interface AppLocale {
  /** 화면 언어. 새 프로필의 `language`가 됩니다. */
  readonly language: AppLanguage;
  /** 기기 지역이 한국인지(D29, D58). 지역을 모르면 false입니다. */
  readonly isKoreaRegion: boolean;
}

export type DeviceLocale = Pick<Locale, 'languageCode' | 'languageRegionCode'>;

/**
 * 앱의 언어를 정합니다. 프로필이 있으면 프로필 언어, 없으면 기기 언어입니다(A60).
 * 지원하지 않는 기기 언어와, 이 앱이 모르는 프로필 언어(A78)는 영어입니다.
 */
export function resolveAppLocale(
  device: DeviceLocale | undefined,
  profileLanguage: ProfileLanguage | null,
): AppLocale {
  return {
    language: supportedLanguageOf(profileLanguage ?? device?.languageCode ?? null),
    isKoreaRegion: device?.languageRegionCode === 'KR',
  };
}

/** 프로필 언어를 표시, 요청, 캐시 키에 쓰는 곳은 이 함수를 거칩니다. */
export const supportedLanguageOf = (language: string | null): AppLanguage =>
  language === 'ko' || language === 'ja' ? language : 'en';
