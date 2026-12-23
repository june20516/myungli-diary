import { AndroidImportance, setNotificationChannelAsync } from 'expo-notifications';
import { Platform } from 'react-native';

/** 아침 알림 Android 채널. server가 보내는 `android.notification.channel_id`와 같습니다(#603). */
const MORNING_CHANNEL_ID = 'morning';

/**
 * 아침 알림 채널을 만듭니다. 이미 있으면 이름만 바꿉니다. 이름은 기기 설정에 보여 앱 언어를 따릅니다(W46).
 * 실패해도 던지지 않습니다. 채널이 없으면 Android가 기본 채널로 보입니다.
 */
export async function nameMorningChannel(name: string): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await setNotificationChannelAsync(MORNING_CHANNEL_ID, {
      name,
      importance: AndroidImportance.DEFAULT,
      // 한 번 만든 채널의 진동은 앱이 바꿀 수 없습니다.
      enableVibrate: true,
    });
  } catch {
    // 이름을 못 바꿔도 알림은 보입니다.
  }
}
