import { type ConfigPlugin, type InfoPlist, withInfoPlist } from 'expo/config-plugins';

interface Options {
  readonly isRelease: boolean;
  /** 지원하지 않는 언어에서 보이는 홈 화면 이름. 언어별 이름은 `locales`가 넣습니다. */
  readonly displayName: string;
  /** 로그인 SDK가 앱으로 돌아올 때 쓰는 scheme. */
  readonly loginSchemes: readonly string[];
}

type UrlType = NonNullable<InfoPlist['CFBundleURLTypes']>[number];

/** 개발 빌드가 Metro를 여는 링크(`exp+<slug>`)인지. */
const isDevClientLink = (type: UrlType) =>
  type.CFBundleURLSchemes.every((scheme) => scheme.startsWith('exp+'));

/** Expo가 기본으로 넣는 값 가운데 원래 앱에 없던 것을 걷어 냅니다. */
export function matchFlutterInfoPlist(
  plist: InfoPlist,
  { isRelease, displayName, loginSchemes }: Options,
): InfoPlist {
  const {
    CFBundleURLTypes: urlTypes,
    // Handoff를 쓰지 않습니다.
    NSUserActivityTypes: _activityTypes,
    NSAppTransportSecurity: transportSecurity,
    ...rest
  } = plist;
  const devClientLinks = urlTypes?.filter(isDevClientLink) ?? [];
  return {
    ...rest,
    // 앱이 받는 외부 링크는 로그인 복귀뿐이고, 각 SDK가 직접 받습니다(#1254).
    CFBundleURLTypes: [
      ...loginSchemes.map((scheme) => ({ CFBundleURLSchemes: [scheme] })),
      ...(isRelease ? [] : devClientLinks),
    ],
    // 카카오톡과 LINE 앱으로 로그인할 수 있는지 확인합니다.
    LSApplicationQueriesSchemes: ['kakaokompassauth', 'kakaolink', 'lineauth2'],
    // 로그인 확인 창이 보여 주는 이름입니다. 홈 화면 이름과 다릅니다.
    CFBundleName: '명리일기',
    CFBundleDisplayName: displayName,
    UISupportedInterfaceOrientations: [
      'UIInterfaceOrientationPortrait',
      'UIInterfaceOrientationLandscapeLeft',
      'UIInterfaceOrientationLandscapeRight',
    ],
    // 로컬 네트워크의 평문 http는 Metro와 로컬 server를 쓰는 개발 빌드에만 허용합니다.
    ...(isRelease || !transportSecurity ? {} : { NSAppTransportSecurity: transportSecurity }),
  };
}

export const withIosInfoPlist: ConfigPlugin<Options> = (config, options) =>
  withInfoPlist(config, (mod) => {
    mod.modResults = matchFlutterInfoPlist(mod.modResults, options);
    return mod;
  });
