import { getTrackingPermissionsAsync } from 'expo-tracking-transparency';

/**
 * iOS 앱 추적(ATT)을 허용했는지. 동의 결과를 기록할 때 씁니다(A101).
 *
 * 권한 창은 앱이 직접 띄우지 않습니다. UMP 동의 창이 묻고, 광고 SDK는 허용 여부를 직접 읽습니다.
 */
export const isTrackingAuthorized = async (): Promise<boolean> =>
  (await getTrackingPermissionsAsync()).granted;
