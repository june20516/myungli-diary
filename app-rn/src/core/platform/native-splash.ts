import * as SplashScreen from 'expo-splash-screen';

/** 네이티브 스플래시가 실제로 걷히기까지 기다리는 시간. OS가 알려 주지 않아 넉넉히 둡니다. */
const REMOVAL_MS = 200;

/** 앱이 같은 그림을 그릴 때까지 네이티브 스플래시를 둡니다. 화면을 그리기 전에 불러야 합니다. */
export function keepNativeSplash(): void {
  // 이미 걷혔으면 할 일이 없습니다.
  SplashScreen.preventAutoHideAsync().catch(() => undefined);
}

/**
 * 네이티브 스플래시를 걷고, 다 걷히면 끝납니다. 아래에 같은 그림이 있어 흐려지지 않고 바로 걷습니다. 흐려지는 동안
 * 책이 움직이면 두 권으로 보입니다(#1699).
 */
export async function hideNativeSplash(): Promise<void> {
  SplashScreen.setOptions({ fade: false, duration: 0 });
  SplashScreen.hide();
  await new Promise((resolve) => setTimeout(resolve, REMOVAL_MS));
}
