import type { ApiClient } from '@/core/api/client';
import type { TokenStore } from '@/core/api/token-store';
import type { Clock } from '@/core/clock/clock';
import type { DeviceLocale } from '@/core/l10n/app-locale';
import type { AdConsent } from '@/core/platform/ad-consent';
import type { Ads } from '@/core/platform/ads';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import type { Purchases } from '@/core/platform/purchases';
import type { PushMessaging } from '@/core/platform/push';
import type { ShareSheet } from '@/core/platform/share';
import type { Database } from '@/core/storage/app-database';
import type { SecureStore } from '@/core/storage/secure-store';
import type { SocialSdks } from '@/features/auth/model/social-sdks';

/** 기기 설정에서 정하는 것. */
export interface DeviceSettings {
  /** 흉내 낼 언어와 지역. 없으면 OS의 값을 따릅니다. */
  readonly locale?: DeviceLocale | undefined;
  /** 현재 시간대(IANA 이름). 읽지 못하면 null입니다. */
  readonly timezone: () => string | null;
}

/** 실제 앱과 개발용 시나리오 앱이 다르게 주는 것들. 나머지는 `createAppServices`가 똑같이 만듭니다. */
export interface AppEnvironment {
  readonly baseUrl: string;
  /** 스토어에 보이는 앱 버전. 예: `2.0.0` */
  readonly appVersion: string;
  /** staging 빌드의 빌드 번호. prod 빌드면 null입니다(D154). */
  readonly stagingBuild: string | null;
  /** 실행 중인 OTA의 id. 스토어 빌드에 든 번들로 돌면 null입니다(A207, A209). */
  readonly updateId: string | null;
  /** 요청을 보내는 자리. 없으면 네트워크로 보냅니다. */
  readonly send?: (request: Request) => Promise<Response>;
  readonly database: Database;
  readonly secureStore: SecureStore;
  /** `secureStore`에 토큰을 두는 보관소. */
  readonly tokens: TokenStore;
  readonly clock: Clock;
  readonly reporter: CrashReporter;
  readonly appCheckToken: () => Promise<string | null>;
  readonly push: PushMessaging;
  readonly adConsent: AdConsent;
  /** 광고. staging은 광고를 끝까지 본 것을 `api`로 server에 알립니다(D101). */
  readonly createAds: (api: ApiClient) => Ads;
  readonly purchases: Purchases;
  /** 광고 제거권 상품의 id. */
  readonly adFreeProductIds: ReadonlySet<string>;
  readonly shareSheet: ShareSheet;
  readonly socialSdks: SocialSdks;
  readonly device: DeviceSettings;
  /** 스플래시 덮개가 사라지면 부릅니다. 개발용 앱이 화면을 찍어도 되는 때를 알리는 데 씁니다. */
  readonly onSplashGone?: () => void;
}
