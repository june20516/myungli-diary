import { type CrashReporter, reportError } from './crash-reporter';

interface HermesInternal {
  enablePromiseRejectionTracker?: (options: {
    allRejections: boolean;
    onUnhandled: (id: number, error: unknown) => void;
  }) => void;
}

/**
 * 아무도 잡지 않은 오류와 Promise 실패를 요약만 보고합니다(D64 ②).
 *
 * release에서는 앞선 handler를 부르지 않습니다. 앞선 handler(Crashlytics, RN)는 원본 message를 보고하거나,
 * message를 담은 채 앱을 끝냅니다. debug에서는 RN의 오류 화면이 보이도록 이어서 부릅니다.
 */
export function installGlobalErrorHandlers(reporter: CrashReporter): void {
  const showInDebug = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((error: unknown, isFatal) => {
    reportError(reporter, error);
    if (__DEV__) showInDebug(error, isFatal);
  });

  // debug의 Promise 실패는 RN이 경고로 보입니다.
  if (__DEV__) return;
  const { HermesInternal } = globalThis as { HermesInternal?: HermesInternal };
  HermesInternal?.enablePromiseRejectionTracker?.({
    allRejections: true,
    onUnhandled: (_, error) => {
      reportError(reporter, error);
    },
  });
}
