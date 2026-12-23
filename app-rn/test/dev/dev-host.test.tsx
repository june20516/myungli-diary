import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { registerDevMenuItems } from 'expo-dev-client';
import { useEffect } from 'react';
import { Linking, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { readFixtureFile } from '../support/fixture-files';
import { FakeFlutterData } from '../support/flutter-database';
import { countRows, openNodeDatabase } from '../support/node-database';

import { OfflineError } from '@/core/api/app-error';
import { prepareDatabase } from '@/core/storage/app-database';
import { createDeviceFlags, INSTALLED_KEY } from '@/core/storage/device-flags';
import { DevHost, type DevMode, useDevSession } from '@/dev/dev-host';
import type { DevSession, OpenDatabase } from '@/dev/dev-session';
import { startFakeSession } from '@/dev/fake-session';

jest.mock('expo-dev-client', () => ({ registerDevMenuItems: jest.fn() }));

let directory: string;
let events: string[];
let flutter: FakeFlutterData;
beforeEach(() => {
  flutter = new FakeFlutterData();
  directory = mkdtempSync(join(tmpdir(), 'dev-host-'));
  events = [];
});
afterEach(() => {
  rmSync(directory, { recursive: true });
});

/** 기기처럼 시나리오가 바뀌어도 같은 파일을 엽니다. */
const openDatabase: OpenDatabase = (name) => {
  events.push('open');
  const database = openNodeDatabase(join(directory, `${name}.sqlite`));
  prepareDatabase(database, 'test');
  return Promise.resolve(
    Object.assign(database, {
      closeAsync: () => {
        events.push('close');
        database.close();
        return Promise.resolve();
      },
    }),
  );
};

const mode: DevMode = {
  scenarios: ['new-user', 'member'].map((id) => ({ id, detail: '' })),
  start: (scenarioId, { afterFlutter }) =>
    startFakeSession({
      scenarioId,
      readFixture: readFixtureFile,
      openDatabase,
      flutter: afterFlutter ? flutter : undefined,
    }),
};

let session: DevSession;
function App() {
  const current = useDevSession();
  useEffect(() => {
    session = current;
  }, [current]);
  return <Text>{`실행 중: ${current.scenarioId}`}</Text>;
}

const NO_INSETS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};
const renderHost = (scenarioId: string) =>
  render(
    <SafeAreaProvider initialMetrics={NO_INSETS}>
      <DevHost mode={mode} initialScenarioId={scenarioId}>
        <App />
      </DevHost>
    </SafeAreaProvider>,
  );

test('시나리오의 로그인 상태, 시계, 대역 서버로 시작합니다', async () => {
  await renderHost('member');
  await screen.findByText('실행 중: member');

  expect(await session.tokens.hasSession()).toBe(true);
  expect(session.clock.now().toISOString()).toBe('2026-10-13T03:00:00.000Z');
  expect(await createDeviceFlags(session.database).readBoolean(INSTALLED_KEY)).toBe(true);
});

test('메뉴에서 시나리오를 바꾸면 앞 시나리오의 값을 남기지 않고 다시 시작합니다', async () => {
  await renderHost('member');
  await screen.findByText('실행 중: member');
  await createDeviceFlags(session.database).writeBoolean('dev.flag', true);

  const [item] = jest.mocked(registerDevMenuItems).mock.lastCall?.[0] ?? [];
  await act(() => {
    item?.callback();
  });
  await fireEvent.press(await screen.findByTestId('scenario-new-user'));
  await screen.findByText('실행 중: new-user');

  expect(events).toEqual(['open', 'close', 'open']);
  expect(await createDeviceFlags(session.database).readBoolean('dev.flag')).toBe(false);
  expect(countRows(session.database, 'device_flags')).toBe(1);
  expect(await session.tokens.hasSession()).toBe(false);
});

test('처음 시나리오가 없으면 링크로 고를 때까지 기다립니다', async () => {
  const listen = jest.spyOn(Linking, 'addEventListener');
  await renderHost('');
  await screen.findByTestId('scenario-idle');
  expect(events).toEqual([]);
  const open = (url: string) => act(() => listen.mock.lastCall?.[1]({ url }));

  await open('exp+myungli-diary://other/member');
  expect(screen.getByTestId('scenario-idle')).toBeTruthy();
  await open('exp+myungli-diary://scenario/diary-day-full');
  await screen.findByText('실행 중: diary-day-full');
});

test('링크의 query로 요청의 답, 언어, 버전, 시계, 열 화면을 바꿉니다', async () => {
  const listen = jest.spyOn(Linking, 'addEventListener');
  await renderHost('');
  await screen.findByTestId('scenario-idle');
  const query =
    'fail=GET:/v1/me&cut=GET:/v1/chart&empty=GET:/v1/diaries&locale=en-US&version=9.0.0&open=%2Flegal&clock=2026-10-13T14:59:50Z';
  await act(() =>
    listen.mock.lastCall?.[1]({ url: `exp+myungli-diary://scenario/member?${query}` }),
  );
  await screen.findByText('실행 중: member');

  const send = (path: string) => session.send(new Request(`http://localhost${path}`));
  expect((await send('/v1/me')).status).toBe(503);
  await expect(send('/v1/chart')).rejects.toBeInstanceOf(OfflineError);
  expect(await (await send('/v1/diaries')).json()).toEqual({ items: [] });
  expect((await send('/v1/app-config')).status).toBe(200);
  expect(session).toMatchObject({
    appVersion: '9.0.0',
    openPath: '/legal',
    device: { locale: { languageCode: 'en', languageRegionCode: 'US' } },
    clock: { advances: true },
  });
  expect(session.clock.now().toISOString()).toMatch(/^2026-10-13T14:59:5/);
});

describe('Flutter 앱의 값을 이어받아 시작하는 링크', () => {
  const openLink = async (url: string) => {
    const listen = jest.spyOn(Linking, 'addEventListener');
    await renderHost('');
    await screen.findByTestId('scenario-idle');
    await act(() => listen.mock.lastCall?.[1]({ url }));
  };

  test('초안을 옮기고 시나리오의 계정으로 로그인합니다', async () => {
    await openLink('exp+myungli-diary://scenario/member/after-flutter');
    await screen.findByText('실행 중: member');

    expect(countRows(session.database, 'diary_drafts')).toBeGreaterThan(0);
    expect(await session.tokens.hasSession()).toBe(true);
  });

  test('이어받지 못하면 멈추고 이유를 보입니다', async () => {
    flutter.copyError = new Error('복사하지 못함');
    await openLink('exp+myungli-diary://scenario/member/after-flutter');
    await screen.findByText(/flutter_import.copy/);
  });
});

test('시작하지 못하면 이유를 보이고 다시 시작할 수 있습니다', async () => {
  await renderHost('no-such-scenario');

  await screen.findByText(/없는 시나리오입니다: no-such-scenario/);
  await act(() => fireEvent.press(screen.getByText('처음 시나리오로 다시 시작')));
  await screen.findByText(/없는 시나리오입니다/);
  expect(events).toEqual([]);
});
