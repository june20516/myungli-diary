import type { TokenStore } from '@/core/api/token-store';
import type { Clock } from '@/core/clock/clock';
import type { Purchases } from '@/core/platform/purchases';
import { clearAll, type Database } from '@/core/storage/app-database';
import { createDeviceFlags, INSTALLED_KEY } from '@/core/storage/device-flags';
import type { SecureStore } from '@/core/storage/secure-store';
import type { AppEnvironment, DeviceSettings } from '@/shell/app-environment';

/** 시나리오 하나를 돌리는 동안 앱의 시작 흐름이 실제 것 대신 쓰는 것들. */
export interface DevSession {
  readonly scenarioId: string;
  readonly appVersion: string;
  readonly appCheckToken: () => Promise<string | null>;
  /** 요청을 보내는 자리(`createAppApi`의 `send`). */
  readonly send: (request: Request) => Promise<Response>;
  readonly database: Database;
  readonly secureStore: SecureStore;
  readonly tokens: TokenStore;
  readonly clock: Clock;
  readonly device: DeviceSettings;
  readonly createAds: AppEnvironment['createAds'];
  /** 스토어 상품의 답. 없으면 광고 제거권 하나입니다. */
  readonly products?: Purchases['products'];
  /** 첫 화면 위에 바로 열 경로. */
  readonly openPath?: string;
  readonly close: () => Promise<void>;
}

type ClosableDatabase = Database & { closeAsync(): Promise<void> };
export type OpenDatabase = (name: string) => Promise<ClosableDatabase>;

/** 운영 DB와 섞이지 않는 DB를 열고, 앞 시나리오가 남긴 값을 비웁니다. */
export async function openEmptyDatabase(openDatabase: OpenDatabase): Promise<ClosableDatabase> {
  const database = await openDatabase('myungli_diary_dev');
  try {
    clearAll(database);
    // 비운 DB는 다시 설치한 것처럼 보입니다. 심은 토큰이 버려지지 않게 합니다.
    await createDeviceFlags(database).writeBoolean(INSTALLED_KEY, true);
    return database;
  } catch (error) {
    await database.closeAsync();
    throw error;
  }
}
