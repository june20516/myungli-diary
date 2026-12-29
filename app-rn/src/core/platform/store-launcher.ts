import { Platform } from 'react-native';

import { isTestFlight } from '../../../modules/ios-app-info';

import { tryOpenUrl } from './external-browser';

/** 스토어 페이지를 열 앱이 없어 열지 못했습니다. */
export class StoreUnavailable extends Error {
  override readonly name = 'StoreUnavailable';
}

const APP_STORE_URL = 'https://apps.apple.com/app/id6829967838';
/** TestFlight 앱의 이 앱 페이지. TestFlight 설치본은 그곳에서 새 빌드로 업데이트합니다(#1258). */
const TESTFLIGHT_URL = 'itms-beta://beta.itunes.apple.com/v1/app/6829967838';
const PLAY_STORE_URL = 'market://details?id=app.myungli.diary';
/** 스토어 앱이 없는 Android(에뮬레이터 등)에서 엽니다. */
const PLAY_STORE_WEB_URL = 'https://play.google.com/store/apps/details?id=app.myungli.diary';

/** 스토어의 이 앱 페이지를 엽니다(업데이트 안내 등). */
export async function openStore(): Promise<void> {
  for (const url of storeUrls()) {
    if (await tryOpenUrl(url)) return;
  }
  throw new StoreUnavailable();
}

/** 차례로 열어 볼 주소. */
function storeUrls(): string[] {
  if (Platform.OS === 'android') return [PLAY_STORE_URL, PLAY_STORE_WEB_URL];
  return isTestFlight ? [TESTFLIGHT_URL, APP_STORE_URL] : [APP_STORE_URL];
}
