/* eslint-disable @typescript-eslint/no-deprecated --
   Firebase는 토큰 대신 설치 id(FID)를 권하지만, server 계약의 기기 등록이 `fcmToken`을 받습니다. */
import { getApp } from '@react-native-firebase/app';
import {
  deleteToken,
  getInitialNotification,
  getMessaging,
  getToken,
  onNotificationOpenedApp,
  onTokenRefresh,
  type RemoteMessage,
} from '@react-native-firebase/messaging';
import { getPermissionsAsync, requestPermissionsAsync } from 'expo-notifications';

import type { ScreenId } from '../ia/ia';

import { type CrashReporter, reportError } from './crash-reporter';

type Unsubscribe = () => void;

/** 푸시 알림. 어떤 함수도 던지지 않습니다. */
export interface PushMessaging {
  /** 알림 권한을 묻고, 허락했는지 돌려줍니다. 이미 정해졌으면 묻지 않습니다. */
  requestPermission(): Promise<boolean>;
  /** 묻지 않고 지금 허락돼 있는지 봅니다. */
  hasPermission(): Promise<boolean>;
  /** 지금의 기기 토큰. 받지 못하면 null입니다. */
  token(): Promise<string | null>;
  /** 지금 토큰을 버립니다. 로그아웃한 기기에 이전 계정의 알림이 가지 않게 합니다(#1254). */
  deleteToken(): Promise<void>;
  onTokenRefresh(listener: (token: string) => void): Unsubscribe;
  /** 꺼진 앱을 알림으로 열었으면 보여 줄 화면. 아니면 null입니다. */
  initialOpen(): Promise<ScreenId | null>;
  /** 실행 중에 알림을 누를 때마다 보여 줄 화면을 알립니다. */
  onOpen(listener: (screenId: ScreenId) => void): Unsubscribe;
}

/** 알림이 여는 화면. 모르는 종류(열린 값)면 앱만 열도록 null입니다(#603). */
export const screenOfPush = ({ data }: Pick<RemoteMessage, 'data'>): ScreenId | null =>
  data?.kind === 'morning' ? 'today' : null;

/**
 * FCM으로 알림을 받습니다. 권한은 `expo-notifications`가 맡습니다(RNFirebase의 권한 API는 없어질 예정).
 * Firebase를 시작하지 못했거나 SDK가 실패하면 요약만 보고하고 받지 못한 것으로 봅니다(D64 ②).
 */
export function createFirebasePush(reporter: CrashReporter): PushMessaging {
  const messaging = () => getMessaging(getApp());

  async function orElse<T>(fallback: T, call: () => Promise<T>): Promise<T> {
    try {
      return await call();
    } catch (error) {
      reportError(reporter, error);
      return fallback;
    }
  }
  function subscribe(start: () => Unsubscribe): Unsubscribe {
    try {
      return start();
    } catch (error) {
      reportError(reporter, error);
      return () => undefined;
    }
  }

  return {
    requestPermission: () => orElse(false, async () => (await requestPermissionsAsync()).granted),
    hasPermission: () => orElse(false, async () => (await getPermissionsAsync()).granted),
    token: () => orElse(null, () => getToken(messaging())),
    // 버리지 못해도 다음 계정이 같은 토큰을 등록하면 server가 기기를 옮깁니다(S119).
    deleteToken: () => orElse(undefined, () => deleteToken(messaging())),
    onTokenRefresh: (listener) => subscribe(() => onTokenRefresh(messaging(), listener)),
    initialOpen: () =>
      orElse(null, async () => {
        const message = await getInitialNotification(messaging());
        return message && screenOfPush(message);
      }),
    onOpen: (listener) =>
      subscribe(() =>
        onNotificationOpenedApp(messaging(), (message) => {
          const screenId = screenOfPush(message);
          if (screenId !== null) listener(screenId);
        }),
      ),
  };
}
