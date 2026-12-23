import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import { allRoutes } from '../support/app-routes';
import { readFixtureFile } from '../support/fixture-files';
import { openTestDatabase } from '../support/node-database';
import { settleApp } from '../support/scenario-app';

import { devEnvironmentOf } from '@/dev/dev-environment';
import { DevHost, type DevMode, useDevSession } from '@/dev/dev-host';
import { startFakeSession } from '@/dev/fake-session';
import { App } from '@/shell/app';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));
jest.mock('expo-dev-client', () => ({ registerDevMenuItems: jest.fn() }));

const mode: DevMode = {
  scenarios: [],
  start: (scenarioId) =>
    startFakeSession({
      scenarioId,
      readFixture: readFixtureFile,
      openDatabase: () =>
        Promise.resolve(Object.assign(openTestDatabase(), { closeAsync: () => Promise.resolve() })),
    }),
};

function ScenarioApp() {
  const session = useDevSession();
  return <App environment={devEnvironmentOf(session, 'http://localhost')} />;
}
const Layout = () => (
  <DevHost mode={mode} initialScenarioId="member">
    <ScenarioApp />
  </DevHost>
);

test('시나리오를 바꾸면 보던 화면을 잊고 새 시나리오의 첫 화면에서 시작합니다', async () => {
  jest.useFakeTimers();
  const listen = jest.spyOn(Linking, 'addEventListener');
  await renderRouter({ ...allRoutes(), _layout: Layout }, { initialUrl: '/launch' });
  await settleApp();
  await fireEvent.press(screen.getByTestId('today.exit.diary-view'));
  await settleApp();
  expect(screen.getByTestId('diary-view')).toBeTruthy();

  const open = async (scenarioId: string) => {
    const url = `exp+myungli-diary://scenario/${scenarioId}`;
    await act(() => {
      for (const [, listener] of listen.mock.calls) listener({ url });
    });
    await settleApp();
  };
  await open('member');
  expect(screen.getByTestId('today')).toBeTruthy();
  expect(screen.queryByTestId('diary-view', { includeHiddenElements: true })).toBeNull();

  await open('new-user');
  expect(screen.getByTestId('welcome')).toBeTruthy();
  jest.useRealTimers();
});
