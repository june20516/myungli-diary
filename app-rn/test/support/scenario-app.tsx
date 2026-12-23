import { renderRouter } from 'expo-router/testing-library';

import { allRoutes } from './app-routes';
import { advanceTime } from './design-harness';
import { FakeCrashReporter } from './fake-crash-reporter';
import { FakePush } from './fake-push';
import { readFixtureFile, scenarioOf } from './fixture-files';
import { openTestDatabase } from './node-database';

import { createFakeServer, type FakeServer } from '@/core/api/fake/fake-server';
import { devEnvironmentOf } from '@/dev/dev-environment';
import type { DevSession } from '@/dev/dev-session';
import { startFakeSession } from '@/dev/fake-session';
import { App } from '@/shell/app';
import type { AppEnvironment } from '@/shell/app-environment';

/** 진입 계산이 끝나고 화면이 다 바뀔 때까지. */
export const settleApp = () => advanceTime(1000);

/**
 * 앱 전체를 시나리오로 띄웁니다. 라우트와 시작 흐름은 실제 것이고, server와 기기만 대역입니다. 가짜 시계에서
 * 불러야 합니다.
 */
export async function openScenario(
  scenarioId: string,
  /** 바꿀 환경. 요청을 가로채려면 대역 server를 받는 함수를 줍니다. */
  change: Partial<AppEnvironment> | ((server: FakeServer) => Partial<AppEnvironment>) = {},
  /** 앱을 띄우기 전에 기기에 남겨 둘 것. */
  prepare: (session: DevSession) => Promise<void> = () => Promise.resolve(),
) {
  const server = createFakeServer(scenarioOf(scenarioId), readFixtureFile);
  const reporter = new FakeCrashReporter();
  const push = new FakePush();
  const session = await startFakeSession({
    scenarioId,
    readFixture: readFixtureFile,
    openDatabase: () =>
      Promise.resolve(Object.assign(openTestDatabase(), { closeAsync: () => Promise.resolve() })),
  });
  await prepare(session);
  const environment: AppEnvironment = {
    ...devEnvironmentOf(session, 'http://localhost'),
    send: (request) => server.send(request),
    reporter,
    push,
    ...(typeof change === 'function' ? change(server) : change),
  };
  await renderRouter(
    { ...allRoutes(), _layout: () => <App environment={environment} /> },
    { initialUrl: '/launch' },
  );
  await settleApp();
  return { server, reporter, push, environment, ...session };
}
