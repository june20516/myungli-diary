import { type CrashReporter, crashSummaryOf } from '@/core/platform/crash-reporter';
import { isConnectivityError } from '@/core/storage/cache-first';

/**
 * 기기 시간대가 프로필 사본과 다르면 server에 알리는 함수를 만듭니다.
 *
 * - UTC와의 차이가 아니라 IANA 이름으로 비교합니다. 차이가 같은 다른 지역으로 옮겨도 프로필은 바뀌어야 합니다.
 * - 사본이 없으면(재설치, 다른 기기 로그인) server의 시간대가 옛것일 수 있어 한 번 보냅니다.
 * - 진행 중에 또 부르면 진행 중인 것을 함께 기다립니다.
 * - 실패는 던지지 않습니다. 사본이 그대로라 다음에 다시 보냅니다. 연결 오류가 아니면 요약을 보고합니다.
 */
export function createTimezoneSync(options: {
  /** 로그인과 온보딩이 끝난 상태인지. */
  isReady: () => boolean;
  /** 프로필 사본의 시간대. 사본이 없으면 null입니다. */
  readProfileTimezone: () => Promise<string | null>;
  deviceTimezone: () => string | null;
  /** 프로필을 고치고 응답을 사본으로 남깁니다. */
  updateProfileTimezone: (timezone: string) => Promise<unknown>;
  reporter: CrashReporter;
}): () => Promise<void> {
  const { isReady, readProfileTimezone, deviceTimezone, updateProfileTimezone, reporter } = options;
  let syncing: Promise<void> | null = null;

  async function sync(): Promise<void> {
    try {
      const profileTimezone = await readProfileTimezone();
      const device = deviceTimezone();
      if (device === null || device === profileTimezone) return;
      await updateProfileTimezone(device);
    } catch (error) {
      if (isConnectivityError(error)) return;
      reporter.record(crashSummaryOf(error), error instanceof Error ? error.stack : undefined);
    }
  }

  return async () => {
    if (syncing === null && !isReady()) return;
    syncing ??= sync().finally(() => {
      syncing = null;
    });
    await syncing;
  };
}
