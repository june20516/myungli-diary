import type { TokenStore } from '@/core/api/token-store';
import { type CrashReporter, reportError } from '@/core/platform/crash-reporter';
import type { PushMessaging } from '@/core/platform/push';
import { clearSignedOutData, type Database } from '@/core/storage/app-database';
import { type DeviceFlags, REGISTERED_DEVICE_ID_KEY } from '@/core/storage/device-flags';
import type { DeviceRegistrar } from '@/features/device/application/device-registrar';

/**
 * 어떤 경로로 로그아웃해도 이전 계정이 이 기기에 남긴 것을 지웁니다.
 *
 * 기기에는 한 번에 한 계정만 로그인하므로 계정을 가리지 않고 모두 지웁니다. 한 단계가 실패해도 나머지는 합니다.
 * 이 기기의 알림 설정은 server에 남아, 같은 계정이 다시 로그인하면 이어집니다(D157 ③).
 */
export function cleanOnSignOut(options: {
  tokens: TokenStore;
  database: Database;
  flags: DeviceFlags;
  registrar: DeviceRegistrar;
  push: PushMessaging;
  reporter: CrashReporter;
}): void {
  const { tokens, database, flags, registrar, push, reporter } = options;

  async function attempt(step: () => Promise<void> | void): Promise<void> {
    try {
      await step();
    } catch (error) {
      reportError(reporter, error);
    }
  }

  async function clean(): Promise<void> {
    registrar.releaseForSignOut();
    await attempt(() => {
      clearSignedOutData(database);
    });
    await attempt(() => flags.remove(REGISTERED_DEVICE_ID_KEY));
    // 해제 요청을 보내지 못했어도 이전 계정의 알림이 이 기기로 오지 않게 합니다(#1254).
    await attempt(() => push.deleteToken());
  }

  tokens.subscribe((event) => {
    if (event === 'signedOut') void clean();
  });
}
