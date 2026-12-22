import { createFakeServer, type FakeServer } from '@/core/api/fake/fake-server';
import { findFixture, type ReadFixture } from '@/core/api/fake/fixtures';
import { parseScenarios, type Scenario } from '@/core/api/fake/scenario';
import type { components } from '@/core/api/gen/schema';
import { TokenStore } from '@/core/api/token-store';
import { type Clock, noonClockOn } from '@/core/clock/clock';
import { clearAll, type Database } from '@/core/storage/app-database';
import { createDeviceFlags, INSTALLED_KEY } from '@/core/storage/device-flags';
import { createMemorySecureStore } from '@/core/storage/memory-secure-store';
import type { SecureStore } from '@/core/storage/secure-store';

/** 운영 DB와 섞이지 않게 따로 둡니다. */
const FAKE_DATABASE_NAME = 'myungli_diary_fake';

export type OpenDatabase = (name: string) => Promise<Database & { closeAsync(): Promise<void> }>;

/** 시나리오 하나를 돌리는 동안의 대역. 앱의 시작 흐름이 실제 것 대신 씁니다. */
export interface FakeSession {
  readonly scenario: Scenario;
  readonly server: FakeServer;
  readonly database: Database;
  readonly secureStore: SecureStore;
  readonly tokens: TokenStore;
  /** 시나리오의 오늘 정오에 멈춘 시계. */
  readonly clock: Clock;
  readonly close: () => Promise<void>;
}

export const readScenarios = (readFixture: ReadFixture): Scenario[] =>
  parseScenarios(readFixture('scenarios.json'));

/** 앞 시나리오가 남긴 값을 비우고, 시나리오의 로그인 상태로 시작합니다. */
export async function startFakeSession(options: {
  scenarioId: string;
  readFixture: ReadFixture;
  openDatabase: OpenDatabase;
}): Promise<FakeSession> {
  const { scenarioId, readFixture, openDatabase } = options;
  const scenario = readScenarios(readFixture).find(({ id }) => id === scenarioId);
  if (!scenario) throw new Error(`없는 시나리오입니다: ${scenarioId}`);

  const secureStore = createMemorySecureStore();
  const tokens = new TokenStore(secureStore);
  if (scenario.signedIn) await tokens.seedRefreshToken(refreshTokenOf(scenario, readFixture));

  const database = await openDatabase(FAKE_DATABASE_NAME);
  try {
    clearAll(database);
    // 비운 DB는 다시 설치한 것처럼 보입니다. 심은 토큰이 버려지지 않게 합니다.
    await createDeviceFlags(database).writeBoolean(INSTALLED_KEY, true);
  } catch (error) {
    await database.closeAsync();
    throw error;
  }
  return {
    scenario,
    server: createFakeServer(scenario, readFixture),
    database,
    secureStore,
    tokens,
    clock: noonClockOn(scenario.today, scenario.timezone),
    close: () => database.closeAsync(),
  };
}

function refreshTokenOf({ id, lineage }: Scenario, readFixture: ReadFixture): string {
  const pair = findFixture(readFixture, lineage, ['refreshToken'])?.responses[0].body as
    components['schemas']['TokenPair'] | undefined;
  if (!pair) throw new Error(`${id} 시나리오에 refreshToken fixture가 없습니다.`);
  return pair.refreshToken;
}
