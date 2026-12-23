import type { ThisDevice } from './this-device';

import { type CrashReporter, reportUnlessAppError } from '@/core/platform/crash-reporter';
import type { PushMessaging } from '@/core/platform/push';

export type DeviceRegistrar = ReturnType<typeof startDeviceRegistrar>;

/**
 * 토큰이 바뀌면 이 기기를 새 토큰으로 다시 등록합니다. server는 같은 설치 id를 같은 기기로 봅니다.
 *
 * 첫 등록은 진입 계산이 합니다. 로그아웃은 server가 그 세션의 기기를 끄므로 기기를 지우지 않습니다. 지우면 고른 알림
 * 설정도 사라집니다(AQ4-A2).
 */
export function startDeviceRegistrar(options: {
  thisDevice: ThisDevice;
  push: PushMessaging;
  reporter: CrashReporter;
}) {
  const { thisDevice, push, reporter } = options;
  let isReady = false;
  /** 로그아웃을 시작하고 진입이 `ready`를 벗어날 때까지 참입니다. */
  let isSigningOut = false;

  async function registerAgain(): Promise<void> {
    // 기다리는 사이 로그아웃할 수 있어, 자기 차례가 온 뒤에 봅니다.
    await thisDevice.registrationSettled();
    if (!isReady || isSigningOut || thisDevice.store.getState() === null) return;
    try {
      await thisDevice.register();
    } catch (error) {
      reportUnlessAppError(reporter, error);
    }
  }
  const stop = push.onTokenRefresh(() => void registerAgain());

  return {
    stop,
    /** 진입 갈래가 바뀔 때마다 부릅니다. */
    entryChanged(isNowReady: boolean): void {
      isReady = isNowReady;
      if (!isNowReady) isSigningOut = false;
    },
    /** 로그아웃 전에 부릅니다. 그사이 토큰이 바뀌어도 이전 계정으로 등록하지 않습니다. */
    releaseForSignOut(): void {
      isSigningOut = true;
      thisDevice.forget();
    },
  };
}
