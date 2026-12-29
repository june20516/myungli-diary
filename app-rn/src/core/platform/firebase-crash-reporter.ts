import { getApp } from '@react-native-firebase/app';
import {
  getCrashlytics,
  log,
  recordError,
  setAttribute,
  setUserId,
} from '@react-native-firebase/crashlytics';
import * as Updates from 'expo-updates';

import { isScreenId } from '../ia/ia';

import type { CrashReporter, CrashSummary } from './crash-reporter';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Crashlytics로 보고합니다(D64). debug 빌드에서는 SDK가 수집하지 않습니다.
 *
 * 보고를 기다리지 않고, SDK의 실패는 삼켜 부르는 쪽을 막지 않습니다.
 * `getCrashlytics`는 처음 부를 때 원본 오류를 보내는 전역 handler를 답니다. 만든 뒤에 꼭
 * `installGlobalErrorHandlers`로 덮습니다.
 */
export function createFirebaseCrashReporter(): CrashReporter {
  const crashlytics = getCrashlytics(getApp());
  // 호출 기록을 풀 source map을 이 값으로 고릅니다(`tool/source-map.sh`).
  ignoreFailure(() => setAttribute(crashlytics, 'updateId', runningUpdateId()));
  return {
    record: (summary, frames) => {
      ignoreFailure(() => {
        const error = new Error(summaryText(summary));
        error.stack = `Error\n${frames}`;
        // 이름을 주면 콘솔의 제목이 됩니다. 없으면 모든 오류의 제목이 번들 파일 이름입니다.
        recordError(crashlytics, error, summary.errorType);
      });
    },
    setUser: (accountId) => {
      const id = accountId !== null && UUID.test(accountId) ? accountId : '';
      ignoreFailure(() => setUserId(crashlytics, id));
    },
    breadcrumb: (screenId) => {
      if (!isScreenId(screenId)) return;
      ignoreFailure(() => {
        log(crashlytics, `screen: ${screenId}`);
      });
    },
  };
}

/** 실행 중인 OTA의 id. 스토어 빌드에 든 번들이면 `embedded`입니다. */
const runningUpdateId = (): string =>
  Updates.isEmbeddedLaunch ? 'embedded' : (Updates.updateId ?? 'embedded');

function summaryText({ errorType, code, status }: CrashSummary): string {
  const fields = [
    `errorType: ${errorType}`,
    ...(code === undefined ? [] : [`code: ${code}`]),
    ...(status === undefined ? [] : [`status: ${String(status)}`]),
  ];
  return `CrashSummary(${fields.join(', ')})`;
}

/** 동기로 던지는 실패와 Promise의 실패를 모두 삼킵니다. */
function ignoreFailure(send: () => unknown): void {
  new Promise((resolve) => {
    resolve(send());
  }).catch(() => undefined);
}
