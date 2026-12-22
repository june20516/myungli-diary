import { appExtra } from './app-extra';
import { type CrashReporter, reportError } from './crash-reporter';
import { createAppCheckTokenSource } from './firebase-app-check';
import { createFirebaseCrashReporter } from './firebase-crash-reporter';
import { installGlobalErrorHandlers } from './global-error-handlers';

/** 보고 경로를 확인하는 시험 오류(A105). `CRASHLYTICS_SELF_TEST=true`로 만든 빌드만 보고합니다. */
export class CrashlyticsSelfTest extends Error {
  override readonly name = 'CrashlyticsSelfTest';
}

export interface FirebaseServices {
  readonly reporter: CrashReporter;
  /** App Check 토큰을 읽습니다. 받지 못하면 null입니다. */
  readonly appCheckToken: () => Promise<string | null>;
}

/** Crashlytics와 App Check를 켭니다. 앱을 시작할 때 한 번 부릅니다. */
export function startFirebase(): FirebaseServices {
  const reporter = createFirebaseCrashReporter();
  installGlobalErrorHandlers(reporter);
  if (appExtra.crashlyticsSelfTest) reportError(reporter, new CrashlyticsSelfTest());
  return {
    reporter,
    appCheckToken: createAppCheckTokenSource(appExtra.appCheckDebugToken, reporter),
  };
}
