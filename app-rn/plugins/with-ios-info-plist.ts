import { type ConfigPlugin, type InfoPlist, withInfoPlist } from 'expo/config-plugins';

interface Options {
  readonly isRelease: boolean;
}

/** Expo가 기본으로 넣는 값 가운데 원래 앱에 없던 것을 걷어 냅니다. */
export function matchFlutterInfoPlist(plist: InfoPlist, { isRelease }: Options): InfoPlist {
  const {
    // 앱이 받는 외부 링크가 없습니다(#1254). 로그인 복귀 scheme은 로그인 모듈을 넣을 때 더합니다(계획 4-1).
    CFBundleURLTypes: _urlTypes,
    // Handoff를 쓰지 않습니다.
    NSUserActivityTypes: _activityTypes,
    NSAppTransportSecurity: transportSecurity,
    ...rest
  } = plist;
  return {
    ...rest,
    // 로그인 확인 창이 보여 주는 이름입니다. 홈 화면 이름은 언어별 문구가 덮습니다(계획 3-3-4).
    CFBundleName: '명리일기',
    CFBundleDisplayName: 'Myungli Diary',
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
