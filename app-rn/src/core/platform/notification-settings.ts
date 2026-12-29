import { applicationId } from 'expo-application';
import { Linking, Platform } from 'react-native';

import { notificationSettingsUrl } from '../../../modules/ios-app-info';

/**
 * 기기 설정의 이 앱 알림 설정을 엽니다. 열지 못하면 던집니다(D157 ⑥).
 *
 * OS에서 알림을 거절해 앱이 다시 물을 수 없을 때 씁니다. Android 8.0(API 26) 아래에는 앱마다의 알림 설정이
 * 없어 앱 정보 화면을 엽니다.
 */
export async function openNotificationSettings(): Promise<void> {
  if (Platform.OS === 'android' && Platform.Version >= 26) {
    await Linking.sendIntent('android.settings.APP_NOTIFICATION_SETTINGS', [
      { key: 'android.provider.extra.APP_PACKAGE', value: applicationId ?? '' },
    ]);
  } else if (notificationSettingsUrl) {
    await Linking.openURL(notificationSettingsUrl);
  } else {
    await Linking.openSettings();
  }
}
