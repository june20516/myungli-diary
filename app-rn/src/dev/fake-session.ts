import { type DevSession, type OpenDatabase, openEmptyDatabase } from './dev-session';

import { createFakeServer } from '@/core/api/fake/fake-server';
import { findFixture, type ReadFixture } from '@/core/api/fake/fixtures';
import { parseScenarios, type Scenario } from '@/core/api/fake/scenario';
import type { components } from '@/core/api/gen/schema';
import { TokenStore } from '@/core/api/token-store';
import { noonClockOn } from '@/core/clock/clock';
import { createMemorySecureStore } from '@/core/storage/memory-secure-store';

export const readScenarios = (readFixture: ReadFixture): Scenario[] =>
  parseScenarios(readFixture('scenarios.json'));

/** 대역 서버와 시나리오의 로그인 상태로 시작합니다. 시계는 시나리오의 오늘 정오에 멈춥니다. */
export async function startFakeSession(options: {
  scenarioId: string;
  readFixture: ReadFixture;
  openDatabase: OpenDatabase;
}): Promise<DevSession> {
  const { scenarioId, readFixture, openDatabase } = options;
  const scenario = readScenarios(readFixture).find(({ id }) => id === scenarioId);
  if (!scenario) throw new Error(`없는 시나리오입니다: ${scenarioId}`);

  const secureStore = createMemorySecureStore();
  const tokens = new TokenStore(secureStore);
  if (scenario.signedIn) await tokens.seedRefreshToken(refreshTokenOf(scenario, readFixture));

  const server = createFakeServer(scenario, readFixture);
  const database = await openEmptyDatabase(openDatabase);
  return {
    scenarioId,
    send: (request) => server.send(request),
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
