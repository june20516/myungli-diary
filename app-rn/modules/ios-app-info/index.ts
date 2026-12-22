import { requireOptionalNativeModule } from 'expo';

const nativeModule = requireOptionalNativeModule<{
  isTestFlight: boolean;
  notificationSettingsUrl: string;
}>('IosAppInfo');

/** TestFlight로 설치한 iOS 앱인지. 읽지 못하면 App Store 설치본으로 봅니다. */
export const isTestFlight = nativeModule?.isTestFlight ?? false;

/** 기기 설정의 이 앱 알림 설정을 여는 주소. iOS가 아니면 undefined입니다. */
export const notificationSettingsUrl = nativeModule?.notificationSettingsUrl;
