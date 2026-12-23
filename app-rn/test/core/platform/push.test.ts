import type * as Messaging from '@react-native-firebase/messaging';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { FakeCrashReporter } from '../../support/fake-crash-reporter';

import { createFirebasePush, screenOfPush } from '@/core/platform/push';
import { nameMorningChannel } from '@/core/platform/push-channel';

type Listener = (value: unknown) => void;
const mockSdk = {
  getMessaging: jest.fn(),
  getToken: jest.fn(),
  deleteToken: jest.fn(),
  getInitialNotification: jest.fn(),
  onTokenRefresh: jest.fn(),
  onNotificationOpenedApp: jest.fn(),
};
jest.mock('@react-native-firebase/app', () => ({ getApp: () => 'app' }));
jest.mock('@react-native-firebase/messaging', () => ({
  getMessaging: () => mockSdk.getMessaging() as Messaging.Messaging,
  getToken: (): unknown => mockSdk.getToken(),
  deleteToken: (): unknown => mockSdk.deleteToken(),
  getInitialNotification: (): unknown => mockSdk.getInitialNotification(),
  onTokenRefresh: (_: unknown, listener: Listener): unknown => mockSdk.onTokenRefresh(listener),
  onNotificationOpenedApp: (_: unknown, listener: Listener): unknown =>
    mockSdk.onNotificationOpenedApp(listener),
}));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 5 },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
}));

const granted = { granted: true } as Notifications.NotificationPermissionsStatus;
let reporter: FakeCrashReporter;
const createPush = () => createFirebasePush(reporter);

beforeEach(() => {
  jest.resetAllMocks();
  reporter = new FakeCrashReporter();
});

describe('알림이 여는 화면', () => {
  test('아침 알림이면 오늘 화면입니다', () => {
    expect(screenOfPush({ data: { kind: 'morning', date: '2026-10-28' } })).toBe('today');
  });

  test('모르는 종류와 빈 data는 앱만 엽니다', () => {
    expect(screenOfPush({ data: { kind: 'evening' } })).toBeNull();
    expect(screenOfPush({})).toBeNull();
  });
});

describe('createFirebasePush', () => {
  test('토큰과 권한을 SDK에서 읽고, 정상이면 보고하지 않습니다', async () => {
    mockSdk.getToken.mockResolvedValue('fcm-token');
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue(granted);
    jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValue(granted);
    const push = createPush();

    expect(await push.token()).toBe('fcm-token');
    expect(await push.hasPermission()).toBe(true);
    expect(await push.requestPermission()).toBe(true);
    await push.deleteToken();
    expect(mockSdk.deleteToken).toHaveBeenCalledTimes(1);
    expect(reporter.errors).toEqual([]);
  });

  test('바뀐 토큰을 알리고, 그만 듣는 함수를 돌려줍니다', () => {
    const stop = jest.fn();
    mockSdk.onTokenRefresh.mockImplementation((listener: Listener) => {
      listener('next-token');
      return stop;
    });
    const tokens: string[] = [];

    createPush().onTokenRefresh((token) => tokens.push(token))();
    expect(tokens).toEqual(['next-token']);
    expect(stop).toHaveBeenCalledTimes(1);
  });

  test('실행 중에 누른 알림은 아는 종류만 알립니다', () => {
    mockSdk.onNotificationOpenedApp.mockImplementation((listener: Listener) => {
      listener({ data: { kind: 'evening' } });
      listener({ data: { kind: 'morning' } });
    });
    const opened: string[] = [];

    createPush().onOpen((screenId) => opened.push(screenId));
    expect(opened).toEqual(['today']);
  });

  test('꺼진 앱을 연 알림의 화면을 돌려줍니다', async () => {
    mockSdk.getInitialNotification.mockResolvedValueOnce({ data: { kind: 'morning' } });
    expect(await createPush().initialOpen()).toBe('today');
    mockSdk.getInitialNotification.mockResolvedValueOnce(null);
    expect(await createPush().initialOpen()).toBeNull();
  });

  test('Firebase를 시작하지 못했으면 던지지 않고 요약만 보고합니다(D64 ②, #1625)', async () => {
    mockSdk.getMessaging.mockImplementation(() => {
      throw new TypeError('초기화 전');
    });
    jest.mocked(Notifications.getPermissionsAsync).mockRejectedValue(new TypeError('실패'));
    jest.mocked(Notifications.requestPermissionsAsync).mockRejectedValue(new TypeError('실패'));
    const push = createPush();
    const listener = jest.fn();

    expect(await push.requestPermission()).toBe(false);
    expect(await push.hasPermission()).toBe(false);
    expect(await push.token()).toBeNull();
    await push.deleteToken();
    expect(await push.initialOpen()).toBeNull();
    push.onOpen(listener)();
    push.onTokenRefresh(listener)();
    expect(listener).not.toHaveBeenCalled();
    expect(reporter.errors).toEqual(Array(7).fill({ errorType: 'TypeError' }));
  });
});

describe('nameMorningChannel', () => {
  test('Android에 id가 morning인 채널을 받은 이름으로 만듭니다', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await nameMorningChannel('아침 운세');
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith('morning', {
      name: '아침 운세',
      importance: 5,
      enableVibrate: true,
    });
  });

  test('iOS에서는 아무것도 하지 않습니다', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    await nameMorningChannel('아침 운세');
    expect(Notifications.setNotificationChannelAsync).not.toHaveBeenCalled();
  });

  test('만들지 못해도 던지지 않습니다', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.mocked(Notifications.setNotificationChannelAsync).mockRejectedValue(new Error('실패'));
    await expect(nameMorningChannel('아침 운세')).resolves.toBeUndefined();
  });
});
