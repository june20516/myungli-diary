import { Linking } from 'react-native';

/** 페이지를 열 브라우저가 없어 열지 못했습니다. */
export class BrowserUnavailable extends Error {
  override readonly name = 'BrowserUnavailable';
}

/** 웹 페이지를 앱 밖 브라우저로 엽니다(약관, 개인정보 처리방침 등). */
export async function openExternalBrowser(url: string): Promise<void> {
  if (!(await tryOpenUrl(url))) throw new BrowserUnavailable();
}

/** 주소를 여는 앱으로 넘깁니다. 열었으면 true입니다. */
export const tryOpenUrl = (url: string): Promise<boolean> =>
  Linking.openURL(url).then(
    () => true,
    () => false,
  );
