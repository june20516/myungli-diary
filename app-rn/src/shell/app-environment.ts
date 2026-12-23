import type { TokenStore } from '@/core/api/token-store';
import type { Clock } from '@/core/clock/clock';
import type { AdConsent } from '@/core/platform/ad-consent';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import type { PushMessaging } from '@/core/platform/push';
import type { Database } from '@/core/storage/app-database';

/** 실제 앱과 개발용 시나리오 앱이 다르게 주는 것들. 나머지는 `createAppServices`가 똑같이 만듭니다. */
export interface AppEnvironment {
  readonly baseUrl: string;
  /** 스토어에 보이는 앱 버전. 예: `2.0.0` */
  readonly appVersion: string;
  /** 요청을 보내는 자리. 없으면 네트워크로 보냅니다. */
  readonly send?: (request: Request) => Promise<Response>;
  readonly database: Database;
  readonly tokens: TokenStore;
  readonly clock: Clock;
  readonly reporter: CrashReporter;
  readonly appCheckToken: () => Promise<string | null>;
  readonly push: PushMessaging;
  readonly adConsent: AdConsent;
}
