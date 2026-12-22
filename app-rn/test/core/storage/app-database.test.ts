import { copyFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { countRows, openNodeDatabase, openTestDatabase } from '../../support/node-database';

import {
  clearAccountData,
  clearAll,
  clearSignedOutData,
  type Database,
  prepareDatabase,
  SCHEMA_VERSION,
} from '@/core/storage/app-database';
import { createCacheStore } from '@/core/storage/cache-store';
import { createDeviceFlags, INSTALLATION_ID_KEY, INSTALLED_KEY } from '@/core/storage/device-flags';

/** Flutter 앱의 코드(drift, 스키마 4)가 만든 DB 파일입니다. */
const FLUTTER_DATABASE = resolve(__dirname, '../../fixtures/database/flutter-v4.sqlite');

const TABLES = ['cached_responses', 'diary_drafts', 'onboarding_inputs', 'device_flags'];

function openFlutterDatabase() {
  const copy = join(mkdtempSync(join(tmpdir(), 'myungli-db-')), 'copy.sqlite');
  copyFileSync(FLUTTER_DATABASE, copy);
  return openNodeDatabase(copy);
}

async function columnsOf(database: Database, table: string) {
  const columns = await database.getAllAsync<Record<string, unknown>>(
    `SELECT name, type, "notnull", dflt_value, pk FROM pragma_table_info('${table}')`,
  );
  return columns.map((column) => ({ ...column }));
}

describe('스키마', () => {
  test.each(TABLES)('%s의 열이 Flutter DB와 같습니다', async (table) => {
    const columns = await columnsOf(openTestDatabase(), table);

    expect(columns).not.toHaveLength(0);
    expect(columns).toEqual(await columnsOf(openFlutterDatabase(), table));
  });

  test('새 DB의 판은 Flutter DB와 같고, 다시 준비해도 값이 남습니다', async () => {
    const database = openTestDatabase();
    await createDeviceFlags(database).write('k', 'v');

    prepareDatabase(database, 'test');

    expect(database.getFirstSync('PRAGMA user_version')).toEqual({ user_version: SCHEMA_VERSION });
    expect(await createDeviceFlags(database).read('k')).toBe('v');
  });

  test('모르는 판이면 열지 않습니다', () => {
    const database = openNodeDatabase();
    database.execSync('PRAGMA user_version = 5');

    expect(() => {
      prepareDatabase(database, 'test');
    }).toThrow('모르는 DB 스키마 판입니다: 5');
  });

  test('온보딩 입력은 한 행만 둡니다', () => {
    const insert = "INSERT INTO onboarding_inputs (id, json, updated_at) VALUES (2, '{}', 0)";

    expect(() => openTestDatabase().runSync(insert)).toThrow('CHECK constraint failed');
  });
});

test('Flutter DB를 열면 초안과 기기 값은 남고 응답 캐시는 비웁니다(AQ7-R3)', async () => {
  const database = openFlutterDatabase();
  expect(countRows(database, 'cached_responses')).toBe(1);

  prepareDatabase(database, 'contract-1');

  const flags = createDeviceFlags(database);
  expect(countRows(database, 'cached_responses')).toBe(0);
  expect(database.getFirstSync('SELECT body, guide_detached FROM diary_drafts')).toEqual({
    body: '쓰던 일기',
    guide_detached: 0,
  });
  expect(countRows(database, 'onboarding_inputs')).toBe(1);
  expect(await flags.readBoolean(INSTALLED_KEY)).toBe(true);
  expect(await flags.read(INSTALLATION_ID_KEY)).toBe('3b241101-e2bb-4255-8caf-4136c566a962');
});

test('계약이 같으면 응답 캐시가 남고, 바뀌면 비웁니다(AQ7-R3)', async () => {
  const database = openNodeDatabase();
  prepareDatabase(database, 'contract-1');
  const cache = createCacheStore(database, 'a');
  await cache.write('daily', 'k', '{"old":"shape"}', { access: 'unlocked' });

  prepareDatabase(database, 'contract-1');
  expect(await cache.read('daily', 'k')).toBe('{"old":"shape"}');

  prepareDatabase(database, 'contract-2');
  expect(await cache.read('daily', 'k')).toBeNull();
});

describe('정리', () => {
  let database: Database;

  beforeEach(async () => {
    database = openTestDatabase();
    for (const account of ['a', 'b']) {
      await createCacheStore(database, account).write('daily', 'k', '{}', { access: 'unlocked' });
      database.runSync(
        "INSERT INTO diary_drafts (account_id, date, body, updated_at) VALUES (?, '2026-10-13', '초안', 0)",
        account,
      );
    }
    database.runSync("INSERT INTO onboarding_inputs (json, updated_at) VALUES ('{}', 0)");
  });

  const counts = () => TABLES.map((table) => countRows(database, table));

  test('clearAccount는 그 계정의 캐시와 초안만 지웁니다', async () => {
    createCacheStore(database, 'a').clearAccount();

    expect(await createCacheStore(database, 'b').read('daily', 'k')).toBe('{}');
    expect(database.getFirstSync('SELECT account_id FROM diary_drafts')).toEqual({
      account_id: 'b',
    });
    expect(counts()).toEqual([1, 1, 1, 1]);
  });

  test('clearAccountData는 온보딩 입력과 기기 플래그를 남깁니다', () => {
    clearAccountData(database);
    expect(counts()).toEqual([0, 0, 1, 1]);
  });

  test('clearSignedOutData는 기기 플래그만 남깁니다', () => {
    clearSignedOutData(database);
    expect(counts()).toEqual([0, 0, 0, 1]);
  });

  test('clearAll은 모두 지웁니다', () => {
    clearAll(database);
    expect(counts()).toEqual([0, 0, 0, 0]);
  });
});
