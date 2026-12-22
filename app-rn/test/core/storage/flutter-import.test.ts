import { existsSync, rmSync, writeFileSync } from 'node:fs';

import { FakeCrashReporter } from '../../support/fake-crash-reporter';
import { copyFlutterDatabase } from '../../support/flutter-database';
import { countRows, openNodeDatabase, openTestDatabase } from '../../support/node-database';

import { type Database } from '@/core/storage/app-database';
import { createCacheStore } from '@/core/storage/cache-store';
import {
  createDeviceFlags,
  INSTALLATION_ID_KEY,
  INSTALLED_KEY,
  REGISTERED_DEVICE_ID_KEY,
} from '@/core/storage/device-flags';
import { importFlutterData } from '@/core/storage/flutter-import';
import { createMemorySecureStore } from '@/core/storage/memory-secure-store';
import { SECURE_KEYS, type SecureStore } from '@/core/storage/secure-store';

const FLUTTER_INSTALLATION_ID = '3b241101-e2bb-4255-8caf-4136c566a962';
const { refreshToken, pendingRevocations } = SECURE_KEYS;

/** 기기에 남은 Flutter 앱의 흉내. 부를 때마다 실제 Flutter DB를 새로 복사합니다. */
class FakeFlutterData {
  modifiedAt: number | null = 1000;
  secureValues = new Map<string, string>([
    [refreshToken, 'flutter-token'],
    [pendingRevocations, '["revoke"]'],
  ]);
  /** 복사본에 할 일. 판을 바꾸거나 깨뜨릴 때 씁니다. */
  alterCopy: (path: string) => void = () => undefined;
  secureError: Error | null = null;
  copyError: Error | null = null;
  copy = '';

  databaseModifiedAt = () => Promise.resolve(this.modifiedAt);

  copyDatabase = () => {
    if (this.copyError) return Promise.reject(this.copyError);
    this.copy = copyFlutterDatabase();
    this.alterCopy(this.copy);
    return Promise.resolve(this.copy);
  };

  deleteDatabaseCopy = () => {
    rmSync(this.copy, { force: true });
    return Promise.resolve();
  };

  readSecureValue = (key: string) =>
    this.secureError
      ? Promise.reject(this.secureError)
      : Promise.resolve(this.secureValues.get(key) ?? null);
}

const runSql = (sql: string) => (path: string) => {
  const database = openNodeDatabase(path);
  database.execSync(sql);
  database.close();
};

let database: Database;
let secureStore: SecureStore;
let flutter: FakeFlutterData;
let reporter: FakeCrashReporter;

beforeEach(() => {
  database = openTestDatabase();
  secureStore = createMemorySecureStore();
  flutter = new FakeFlutterData();
  reporter = new FakeCrashReporter();
});

const run = () => importFlutterData({ database, secureStore, flutter, reporter });
const flags = () => createDeviceFlags(database);
const draftBodies = async () =>
  (await database.getAllAsync<{ body: string }>('SELECT body FROM diary_drafts')).map(
    ({ body }) => body,
  );

function writeDraft(body: string) {
  database.runSync(
    "INSERT INTO diary_drafts (account_id, date, body, updated_at) VALUES ('rn', '2026-12-23', ?, 0)",
    body,
  );
}

test('초안, 온보딩 입력, 기기 값과 로그인을 이어받습니다', async () => {
  await run();

  expect(await draftBodies()).toEqual(['쓰던 일기']);
  expect(countRows(database, 'onboarding_inputs')).toBe(1);
  expect(await flags().readBoolean(INSTALLED_KEY)).toBe(true);
  expect(await flags().read(INSTALLATION_ID_KEY)).toBe(FLUTTER_INSTALLATION_ID);
  expect(await secureStore.read(refreshToken)).toBe('flutter-token');
  expect(await secureStore.read(pendingRevocations)).toBe('["revoke"]');
  expect(reporter.errors).toEqual([]);
});

test('응답 캐시는 이어받지 않습니다(AQ7-R3)', async () => {
  await run();

  expect(countRows(database, 'cached_responses')).toBe(0);
});

test('일기가 든 복사본을 남기지 않습니다', async () => {
  await run();

  expect(flutter.copy).not.toBe('');
  expect(existsSync(flutter.copy)).toBe(false);
});

test('Flutter DB가 없으면 보안 저장소에 남은 로그인을 이어받지 않습니다', async () => {
  flutter.modifiedAt = null;

  await run();

  expect(await secureStore.read(refreshToken)).toBeNull();
  expect(await flags().readBoolean(INSTALLED_KEY)).toBe(false);
});

test('Flutter DB에 설치 표시가 없으면 로그인을 이어받지 않습니다', async () => {
  flutter.alterCopy = runSql(`DELETE FROM device_flags WHERE key = '${INSTALLED_KEY}'`);

  await run();

  expect(await secureStore.read(refreshToken)).toBeNull();
  expect(await flags().readBoolean(INSTALLED_KEY)).toBe(false);
});

test('보안값이 일부만 있으면 있는 것만 이어받습니다', async () => {
  flutter.secureValues.delete(refreshToken);

  await run();

  expect(await secureStore.read(refreshToken)).toBeNull();
  expect(await secureStore.read(pendingRevocations)).toBe('["revoke"]');
  expect(reporter.errors).toEqual([]);
});

describe('다시 실행했을 때', () => {
  beforeEach(async () => {
    await run();
    await secureStore.write(refreshToken, 'rn-token');
    await flags().write(REGISTERED_DEVICE_ID_KEY, 'rn-device');
    await createCacheStore(database, 'rn').write('daily', 'k', '{}', { access: 'unlocked' });
    writeDraft('새 앱에서 쓴 일기');
  });

  test('Flutter DB가 그대로면 이 앱의 값을 지킵니다', async () => {
    await run();

    expect(await secureStore.read(refreshToken)).toBe('rn-token');
    expect(await draftBodies()).toContain('새 앱에서 쓴 일기');
  });

  test('Flutter 앱이 다시 쓰였으면 이 앱의 값을 버리고 다시 이어받습니다', async () => {
    flutter.modifiedAt = 2000;
    flutter.secureValues.delete(refreshToken);

    await run();

    expect(await secureStore.read(refreshToken)).toBeNull();
    expect(await draftBodies()).toEqual(['쓰던 일기']);
    expect(await flags().read(REGISTERED_DEVICE_ID_KEY)).toBeNull();
    expect(countRows(database, 'cached_responses')).toBe(0);
  });
});

describe('Flutter DB를 읽지 못하면 로그인만 이어받고, 다시 하지 않습니다', () => {
  const cases: [string, () => void, string][] = [
    [
      '옛 스키마 판',
      () => {
        flutter.alterCopy = runSql('PRAGMA user_version = 3');
      },
      'flutter_import.rows',
    ],
    [
      '깨진 파일',
      () => {
        flutter.alterCopy = (path) => {
          writeFileSync(path, 'x'.repeat(8192));
        };
      },
      'flutter_import.copy',
    ],
    [
      '표 하나가 없는 파일',
      () => {
        flutter.alterCopy = runSql('DROP TABLE onboarding_inputs');
      },
      'flutter_import.rows',
    ],
    [
      '복사 실패',
      () => {
        flutter.copyError = new Error('/비밀 경로');
      },
      'flutter_import.copy',
    ],
  ];

  test.each(cases)('%s', async (_, arrange, code) => {
    arrange();

    await run();

    expect(await secureStore.read(refreshToken)).toBe('flutter-token');
    expect(await flags().readBoolean(INSTALLED_KEY)).toBe(true);
    expect(await draftBodies()).toEqual([]);
    expect(reporter.errors.map((error) => error.code)).toEqual([code]);

    await secureStore.write(refreshToken, 'rn-token');
    await run();
    expect(await secureStore.read(refreshToken)).toBe('rn-token');
  });
});

test('보안값을 읽지 못해도 나머지는 이어받고 값마다 보고합니다', async () => {
  flutter.secureError = new Error('토큰 원문');

  await run();

  expect(await draftBodies()).toEqual(['쓰던 일기']);
  expect(await secureStore.read(refreshToken)).toBeNull();
  const failure = { errorType: 'Error', code: 'flutter_import.secure' };
  expect(reporter.errors).toEqual([failure, failure]);
});

test('DB에 쓰기 전에 끝나 버렸으면 다음 실행에서 처음부터 다시 합니다', async () => {
  const write = jest.spyOn(database, 'withTransactionSync').mockImplementation(() => {
    throw new Error('꺼짐');
  });
  await run();
  write.mockRestore();
  expect(await draftBodies()).toEqual([]);

  await run();

  expect(await draftBodies()).toEqual(['쓰던 일기']);
  expect(await secureStore.read(refreshToken)).toBe('flutter-token');
});

test('시작부터 실패해도 던지지 않습니다', async () => {
  flutter.databaseModifiedAt = () => Promise.reject(new Error('권한 없음'));

  await run();

  expect(reporter.errors).toEqual([{ errorType: 'Error', code: 'flutter_import.start' }]);
});
