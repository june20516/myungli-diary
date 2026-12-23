import { randomUUID } from 'expo-crypto';
import { createStore } from 'zustand/vanilla';

import type { Device, DeviceRepository, NotificationSetting } from '../data/device-repository';

import type { components } from '@/core/api/gen/schema';
import { type CrashReporter, reportUnlessAppError } from '@/core/platform/crash-reporter';
import type { PushMessaging } from '@/core/platform/push';
import { type DeviceFlags, REGISTERED_DEVICE_ID_KEY } from '@/core/storage/device-flags';
import { installationId } from '@/core/storage/installation-id';

export type ThisDevice = ReturnType<typeof createThisDevice>;

/**
 * 이번 실행에서 server에 등록한 이 기기(D157 ③).
 *
 * 기기는 설치 id로 알아보고, 알림 권한이 없어도 토큰 없이 등록합니다. 등록 응답의 `notification`이 이 기기의
 * 알림 설정이라, 진입 계산과 알림 묻기 화면과 설정이 모두 `store`의 값을 읽습니다.
 */
export function createThisDevice(options: {
  devices: DeviceRepository;
  flags: DeviceFlags;
  push: PushMessaging;
  platform: components['schemas']['DevicePlatform'];
  reporter: CrashReporter;
}) {
  const { devices, flags, push, platform, reporter } = options;
  /** 등록 전이면 null입니다. */
  const store = createStore<Device | null>(() => null);
  let registering: Promise<Device> | null = null;
  let checkingPermission: Promise<void> | null = null;
  /** 로그아웃마다 늘어납니다. 그 전에 보낸 요청의 응답이 다음 계정의 값으로 남지 않게 합니다. */
  let session = 0;

  /** 부른 뒤로 로그아웃하지 않았을 때만 응답을 이 기기의 값으로 두는 함수를 만듭니다. */
  function keepInThisSession(): (device: Device) => Device {
    const startedIn = session;
    return (device) => {
      if (startedIn === session) store.setState(device, true);
      return device;
    };
  }

  async function sendRegistration(idempotencyKey: string): Promise<Device> {
    const keep = keepInThisSession();
    const installation = await installationId(flags);
    const fcmToken = (await push.hasPermission()) ? await push.token() : null;
    const previousId = await flags.read(REGISTERED_DEVICE_ID_KEY);
    const device = await devices.register(
      { installationId: installation, platform, ...(fcmToken !== null && { fcmToken }) },
      idempotencyKey,
    );
    keep(device);
    if (previousId !== null && previousId !== device.id) await deleteLeftover(previousId);
    return device;
  }

  /** 설치 id가 없던 때 토큰으로 등록한 기기를 지워 알림이 두 번 가지 않게 합니다. */
  async function deleteLeftover(id: string): Promise<void> {
    try {
      await devices.delete(id);
    } catch (error) {
      reportUnlessAppError(reporter, error);
    }
  }

  /**
   * 지금의 권한과 토큰으로 (다시) 등록합니다. 앞선 등록은 권한을 받기 전의 값을 보냈을 수 있어, 끝나기를 기다렸다가
   * 다시 보냅니다. `idempotencyKey`는 사용자 동작마다 하나이고 재시도에 같은 값을 넘깁니다.
   */
  async function register(idempotencyKey: string = randomUUID()): Promise<Device> {
    const send = () => sendRegistration(idempotencyKey);
    const attempt = registering === null ? send() : registering.then(send, send);
    registering = attempt;
    try {
      return await attempt;
    } finally {
      if (registering === attempt) registering = null;
    }
  }

  /** 이번 실행에서 등록한 기기. 아직이면 등록합니다. */
  const ensure = async (): Promise<Device> =>
    store.getState() ?? (await (registering ?? register()));

  async function updateNotification(notification: NotificationSetting): Promise<Device> {
    const { id } = await ensure();
    const keep = keepInThisSession();
    return keep(await devices.updateNotification(id, notification));
  }

  async function turnOffWithoutPermission(): Promise<void> {
    const device = store.getState();
    if (device?.notification.status !== 'enabled') return;
    const keep = keepInThisSession();
    const startedIn = session;
    try {
      // 권한을 읽는 사이 로그아웃했으면 다른 계정의 기기를 바꾸지 않습니다.
      if ((await push.hasPermission()) || startedIn !== session) return;
      keep(await devices.updateNotification(device.id, { status: 'disabled' }));
    } catch (error) {
      reportUnlessAppError(reporter, error);
    }
  }

  /** 진행 중인 등록이 모두 끝날 때까지 기다립니다. 실패해도 던지지 않습니다. */
  async function registrationSettled(): Promise<void> {
    while (registering !== null) await registering.catch(() => undefined);
  }

  return {
    store,
    ensure,
    register,
    registrationSettled,
    /** 이 기기의 알림을 저장합니다. 등록 전이면 먼저 등록합니다. */
    updateNotification,

    /**
     * OS 알림 권한이 꺼졌는데 이 기기의 알림이 켬이면 끔으로 저장합니다(D157 ⑥, #1699). 권한이 돌아와도 켜지
     * 않습니다. 실패는 던지지 않고, 다음 실행이나 앱으로 돌아올 때 다시 봅니다.
     */
    async disableIfPermissionOff(): Promise<void> {
      checkingPermission ??= turnOffWithoutPermission().finally(() => {
        checkingPermission = null;
      });
      await checkingPermission;
    },

    /** 로그아웃 때 이번 실행의 등록을 잊습니다. 다음 계정은 다시 등록합니다. */
    forget(): void {
      registering = null;
      session += 1;
      store.setState(null, true);
    },
  };
}
