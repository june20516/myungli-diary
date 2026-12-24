import type { FlutterData } from '../../modules/flutter-data';

import { createDevAds } from './dev-ads';
import { type DevSession, type OpenDatabase, openEmptyDatabase } from './dev-session';

import { createFakeServer } from '@/core/api/fake/fake-server';
import { findFixture, type ReadFixture } from '@/core/api/fake/fixtures';
import { parseScenarios, type Scenario } from '@/core/api/fake/scenario';
import type { components } from '@/core/api/gen/schema';
import { TokenStore } from '@/core/api/token-store';
import { noonClockOn } from '@/core/clock/clock';
import type { DeviceLocale } from '@/core/l10n/app-locale';
import type { Database } from '@/core/storage/app-database';
import { createDeviceFlags, INSTALLED_KEY } from '@/core/storage/device-flags';
import { importFlutterData } from '@/core/storage/flutter-import';
import { createMemorySecureStore } from '@/core/storage/memory-secure-store';
import type { SecureStore } from '@/core/storage/secure-store';

export const readScenarios = (readFixture: ReadFixture): Scenario[] =>
  parseScenarios(readFixture('scenarios.json'));

/** fixture가 전제하는 앱 버전. 권장 버전(1.0.1)과 강제 업데이트(99.0.0) 시나리오가 이 값에 맞춰 있습니다. */
const FIXTURE_APP_VERSION = '1.0.0';

/** Flutter 앱의 fake 모드가 쓰는 DB 이름. */
const FLUTTER_FAKE_DATABASE = 'myungli_diary_fake';

/** 대역 서버와 시나리오의 로그인 상태로 시작합니다. 시계는 시나리오의 오늘 정오에 멈춥니다. */
export async function startFakeSession(options: {
  scenarioId: string;
  readFixture: ReadFixture;
  openDatabase: OpenDatabase;
  /** 주면 같은 기기의 Flutter 앱이 fake 모드에서 남긴 값을 이어받아 시작합니다(업데이트 시험). */
  flutter?: FlutterData | undefined;
}): Promise<DevSession> {
  const { scenarioId, readFixture, openDatabase, flutter } = options;
  const scenario = readScenarios(readFixture).find(({ id }) => id === scenarioId);
  if (!scenario) throw new Error(`없는 시나리오입니다: ${scenarioId}`);

  const secureStore = createMemorySecureStore();
  const database = await openEmptyDatabase(openDatabase);
  if (flutter) await importOrThrow(database, secureStore, flutter);
  const tokens = new TokenStore(secureStore);
  if (scenario.signedIn) await tokens.seedRefreshToken(refreshTokenOf(scenario, readFixture));

  const server = createFakeServer(scenario, readFixture);
  return {
    scenarioId,
    appVersion: FIXTURE_APP_VERSION,
    appCheckToken: () => Promise.resolve(null),
    send: (request) => server.send(request),
    database,
    secureStore,
    tokens,
    clock: noonClockOn(scenario.today, scenario.timezone),
    device: { locale: localeOf(scenario), timezone: () => scenario.timezone },
    createAds: () => createDevAds(scenario.rewardedAd),
    close: () => database.closeAsync(),
  };
}

function localeOf({ locale }: Scenario): DeviceLocale | undefined {
  if (locale === null) return undefined;
  const [languageCode = null, languageRegionCode = null] = locale.split('-');
  return { languageCode, languageRegionCode };
}

/** 앱은 이어받기에 실패해도 보고만 하고 시작하지만, 시험에서는 멈춰야 드러납니다. */
async function importOrThrow(
  database: Database,
  secureStore: SecureStore,
  flutter: FlutterData,
): Promise<void> {
  const failures: string[] = [];
  await importFlutterData({
    database,
    secureStore,
    flutter,
    databaseName: FLUTTER_FAKE_DATABASE,
    reporter: {
      record: ({ errorType, code }) => failures.push(`${String(code)} ${errorType}`),
      setUser: () => undefined,
      breadcrumb: () => undefined,
    },
  });
  if (!(await createDeviceFlags(database).readBoolean(INSTALLED_KEY))) {
    failures.push('이어받은 DB에 설치 표시가 없습니다');
  }
  if (failures.length > 0) throw new Error(failures.join(', '));
}

function refreshTokenOf({ id, lineage }: Scenario, readFixture: ReadFixture): string {
  const pair = findFixture(readFixture, lineage, ['refreshToken'])?.responses[0].body as
    components['schemas']['TokenPair'] | undefined;
  if (!pair) throw new Error(`${id} 시나리오에 refreshToken fixture가 없습니다.`);
  return pair.refreshToken;
}
