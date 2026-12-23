import { FakeCrashReporter } from './fake-crash-reporter';
import { createRecordingServer } from './fake-server';
import { readFixtureFile } from './fixture-files';
import { openTestDatabase } from './node-database';

import { createAppApi } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';
import { TokenStore } from '@/core/api/token-store';
import { createCacheStore } from '@/core/storage/cache-store';
import { createMemorySecureStore } from '@/core/storage/memory-secure-store';

type Schemas = components['schemas'];

/** `answer`로 답하는 server, 메모리 DB와 `account-1`의 캐시. 저장소 시험이 씁니다. */
export function createAccountData(
  answer: (request: Request) => Response | Promise<Response>,
  database = openTestDatabase(),
) {
  const server = createRecordingServer(answer);
  const { api } = createAppApi({
    baseUrl: 'https://example.test',
    tokens: new TokenStore(createMemorySecureStore()),
    appCheckToken: () => Promise.resolve(null),
    language: () => 'ko',
    send: server.send,
  });
  const reporter = new FakeCrashReporter();
  return { api, server, database, reporter, cache: createCacheStore(database, 'account-1') };
}

/** `fixtures/<scenario>/<name>.json`의 응답 본문. 부를 때마다 새로 읽어 고쳐도 됩니다. */
const bodyOf = (scenario: string, name: string): unknown =>
  (readFixtureFile(`${scenario}/${name}.json`) as { body: unknown }).body;

export const chartFixture = (scenario = 'member') =>
  bodyOf(scenario, 'getChart') as Schemas['Chart'];
export const dailyFixture = (scenario = 'member') =>
  bodyOf(scenario, 'getDaily') as Schemas['Daily'];
export const calendarFixture = (month: '2026-9' | '2026-10' | '2026-11') =>
  bodyOf('member', `getCalendar__${month}`) as Schemas['Calendar'];
export const glossaryFixture = () => bodyOf('member', 'getGlossary') as Schemas['Glossary'];
