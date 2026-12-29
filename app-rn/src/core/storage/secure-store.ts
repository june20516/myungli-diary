import * as ExpoSecureStore from 'expo-secure-store';

/** 비밀 값(refresh token 등)을 저장하는 키-값 저장소. */
export interface SecureStore {
  /** 없으면 null입니다. */
  read(key: string): Promise<string | null>;
  write(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
}

/** 보안 저장소의 키. Flutter 앱과 같습니다. */
export const SECURE_KEYS = {
  refreshToken: 'auth.refresh',
  /** 오프라인 로그아웃 때 폐기하지 못한 세션(D157 ④). */
  pendingRevocations: 'auth.pendingRevoke',
} as const;

/**
 * iOS Keychain 값은 이 기기 전용이라 암호화 백업이나 기기 이전으로 새 기기에 옮겨지지 않습니다
 * (Android 백업 끔과 대칭). 첫 잠금 해제 뒤에는 백그라운드에서도 읽을 수 있습니다.
 */
const OPTIONS: ExpoSecureStore.SecureStoreOptions = {
  keychainAccessible: ExpoSecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

/** 기기 보안 저장소(iOS Keychain, Android Keystore). */
export const deviceSecureStore: SecureStore = {
  read: (key) => ExpoSecureStore.getItemAsync(key, OPTIONS),
  write: (key, value) => ExpoSecureStore.setItemAsync(key, value, OPTIONS),
  delete: (key) => ExpoSecureStore.deleteItemAsync(key, OPTIONS),
};
