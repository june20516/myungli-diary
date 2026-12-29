import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { signedInTokens } from './signed-in-tokens';

import { createAppApi } from '@/core/api/client';
import { createFakeServer, type FakeServer } from '@/core/api/fake/fake-server';
import type { ReadFixture } from '@/core/api/fake/fixtures';
import { parseScenarios, type Scenario } from '@/core/api/fake/scenario';

const FIXTURE_ROOT = resolve(__dirname, '../../fixtures');

/** 앱에 싣는 `fixtures/`를 파일에서 읽습니다. */
export const readFixtureFile: ReadFixture = (path) => {
  const file = join(FIXTURE_ROOT, path);
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as unknown) : undefined;
};

export const fixtureFolders = (): string[] =>
  readdirSync(FIXTURE_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => name);

export function scenarioOf(id: string): Scenario {
  const scenario = parseScenarios(readFixtureFile('scenarios.json')).find((s) => s.id === id);
  if (!scenario) throw new Error(`없는 시나리오입니다: ${id}`);
  return scenario;
}

/** 대역 서버에 이은 앱의 REST 클라이언트. 따로 주지 않으면 로그인한 상태입니다. `files`를 주면 `fixtures/` 대신 그 내용을 씁니다. */
export function createFakeApi(
  scenario: Scenario,
  files?: Readonly<Record<string, unknown>>,
  tokens = signedInTokens(),
  /** 요청을 가로챕니다. 없으면 모두 대역 server가 답합니다. */
  intercept?: (request: Request, server: FakeServer) => Promise<Response>,
) {
  const server = createFakeServer(scenario, files ? (path) => files[path] : readFixtureFile);
  const { api } = createAppApi({
    baseUrl: 'http://localhost:8080',
    tokens,
    appCheckToken: () => Promise.resolve('app-check'),
    language: () => 'ko',
    send: (request) => (intercept ? intercept(request, server) : server.send(request)),
  });
  return { api, server, tokens };
}
