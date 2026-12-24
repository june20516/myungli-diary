import { AndroidConfig, type ConfigPlugin, withAndroidManifest } from 'expo/config-plugins';

/**
 * 앱의 화면을 `singleTop`으로 엽니다. Expo의 `singleTask`는 결제 중에 은행 앱에 갔다 돌아오면 스토어의 결제 창을
 * 닫아 구매를 취소합니다(RevenueCat 설치 안내). Expo가 scheme을 넣을 때 `singleTask`인 화면을 찾으므로 그 뒤에
 * 돌아야 합니다.
 */
export const withAndroidLaunchMode: ConfigPlugin = (config) =>
  withAndroidManifest(config, (mod) => {
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(mod.modResults);
    activity.$['android:launchMode'] = 'singleTop';
    return mod;
  });
