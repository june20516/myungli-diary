import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** 앱이 지원하는 언어. */
const LANGUAGES = ['en', 'ko', 'ja'] as const;

/** writing이 만드는 문구 원고. */
const ARB_DIR = resolve(__dirname, '../../docs/identity/writing/generated/arb');

/** 앱이 아니라 OS가 보여 주는 문구(결정 A101). */
interface NativeStrings {
  /** 홈 화면 앱 이름(writing W17). */
  readonly appName: string;
  /** iOS 앱 추적 권한 창 설명(#697). */
  readonly trackingPermission: string;
  /**
   * 사진 보관함 접근 설명. 앱은 보관함을 읽지 않지만, 사진 API를 부르는 라이브러리가 들어 있어 없으면 App Store
   * Connect가 빌드를 거부합니다(#1887).
   */
  readonly photoLibraryPermission: string;
  /** 사진 추가 권한 창 설명. 없으면 공유 창에서 "이미지 저장"이 빠집니다(#1887). */
  readonly photoLibraryAddPermission: string;
}

export function readNativeStrings(language: (typeof LANGUAGES)[number]): NativeStrings {
  const path = resolve(ARB_DIR, `app_${language}.arb`);
  const arb = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
  const read = (key: string) => {
    const text = arb[key];
    if (typeof text !== 'string' || text === '') throw new Error(`${path}에 ${key}가 없습니다`);
    return text;
  };
  return {
    appName: read('appTitle'),
    trackingPermission: read('iosTrackingUsageDescription'),
    photoLibraryPermission: read('iosPhotoLibraryUsageDescription'),
    photoLibraryAddPermission: read('iosPhotoLibraryAddUsageDescription'),
  };
}

/** Info.plist에 넣는 사진 권한 설명. */
export const photoUsageDescriptions = (strings: NativeStrings) => ({
  NSPhotoLibraryUsageDescription: strings.photoLibraryPermission,
  NSPhotoLibraryAddUsageDescription: strings.photoLibraryAddPermission,
});

/** Expo `locales` 설정. iOS `InfoPlist.strings`와 Android `strings.xml`을 언어마다 만듭니다. */
export function nativeLocales() {
  return Object.fromEntries(
    LANGUAGES.map((language) => {
      const strings = readNativeStrings(language);
      return [
        language,
        {
          ios: {
            CFBundleDisplayName: strings.appName,
            NSUserTrackingUsageDescription: strings.trackingPermission,
            ...photoUsageDescriptions(strings),
          },
          android: { app_name: strings.appName },
        },
      ];
    }),
  );
}
