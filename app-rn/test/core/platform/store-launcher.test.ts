import { Linking, Platform } from 'react-native';

import { BrowserUnavailable, openExternalBrowser } from '@/core/platform/external-browser';
import { openStore, StoreUnavailable } from '@/core/platform/store-launcher';

const mockAppInfo = { isTestFlight: false };
jest.mock('../../../modules/ios-app-info', () => ({
  get isTestFlight() {
    return mockAppInfo.isTestFlight;
  },
}));

const APP_STORE = 'https://apps.apple.com/app/id6829967838';
const TESTFLIGHT = 'itms-beta://beta.itunes.apple.com/v1/app/6829967838';
const PLAY_STORE = 'market://details?id=app.myungli.diary';
const PLAY_STORE_WEB = 'https://play.google.com/store/apps/details?id=app.myungli.diary';

let tried: string[];
/** `openable`만 열리는 기기로 바꿉니다. */
function setDevice(os: 'ios' | 'android', openable: string[], isTestFlight = false) {
  jest.replaceProperty(Platform, 'OS', os);
  mockAppInfo.isTestFlight = isTestFlight;
  tried = [];
  jest.spyOn(Linking, 'openURL').mockImplementation((url) => {
    tried.push(url);
    return openable.includes(url) ? Promise.resolve() : Promise.reject(new Error(url));
  });
}

afterEach(() => {
  jest.restoreAllMocks();
});

test.each([
  ['Android', 'android', [PLAY_STORE, PLAY_STORE_WEB], false, [PLAY_STORE]],
  ['스토어 앱이 없는 Android', 'android', [PLAY_STORE_WEB], false, [PLAY_STORE, PLAY_STORE_WEB]],
  ['App Store 설치본', 'ios', [APP_STORE, TESTFLIGHT], false, [APP_STORE]],
  ['TestFlight 설치본(#1258)', 'ios', [APP_STORE, TESTFLIGHT], true, [TESTFLIGHT]],
  ['TestFlight 앱이 없는 설치본', 'ios', [APP_STORE], true, [TESTFLIGHT, APP_STORE]],
] as const)('%s의 스토어 페이지', async (_, os, openable, isTestFlight, expected) => {
  setDevice(os, [...openable], isTestFlight);

  await openStore();

  expect(tried).toEqual(expected);
});

test.each(['ios', 'android'] as const)('%s에서 아무 주소도 열지 못하면 던집니다', async (os) => {
  setDevice(os, []);

  await expect(openStore()).rejects.toBeInstanceOf(StoreUnavailable);
});

test('웹 페이지는 받은 주소 그대로 열고, 열지 못하면 던집니다', async () => {
  const page = 'https://example.com/legal/terms?lang=ko';
  setDevice('ios', [page]);
  await openExternalBrowser(page);
  expect(tried).toEqual([page]);

  setDevice('ios', []);
  await expect(openExternalBrowser(page)).rejects.toBeInstanceOf(BrowserUnavailable);
});
