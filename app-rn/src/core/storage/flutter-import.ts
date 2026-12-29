import type { FlutterData } from '../../../modules/flutter-data';
import { type CrashReporter, crashSummaryOf, stackFramesOf } from '../platform/crash-reporter';

import { CACHE_CONTRACT_VERSION_KEY, type Database, SCHEMA_VERSION } from './app-database';
import { createDeviceFlags, INSTALLED_KEY } from './device-flags';
import { DEFAULT_DATABASE_NAME } from './open-app-database';
import { SECURE_KEYS, type SecureStore } from './secure-store';

/** 이어받은 Flutter DB의 수정 시각(unix 밀리초)을 담는 기기 플래그 키. */
export const IMPORTED_AT_KEY = 'flutter.importedAt';

/** 이어받을 표와 열. 응답 캐시는 이어받지 않습니다(AQ7-R3). */
const IMPORTED_TABLES = {
  diary_drafts:
    'account_id, date, diary_id, body, guide_message_key, guide_variant, guide_detached, updated_at',
  onboarding_inputs: 'id, json, updated_at',
  device_flags: 'key, value',
};

/** Flutter DB의 스키마 판이 이어받을 수 있는 판(4)이 아닙니다. */
export class UnsupportedFlutterDatabase extends Error {
  override readonly name = 'UnsupportedFlutterDatabase';
}

/** 실패한 단계를 `code`로 붙여 요약만 보고합니다(D64 ②). */
type ReportFailure = (step: 'start' | 'copy' | 'secure' | 'rows', error: unknown) => void;

interface FlutterImport {
  /** 이 앱의 DB. 표가 준비돼 있어야 합니다. */
  database: Database;
  secureStore: SecureStore;
  flutter: FlutterData;
  reporter: CrashReporter;
  databaseName?: string;
}

/**
 * 같은 기기의 Flutter 앱이 남긴 초안, 온보딩 입력, 기기 값과 로그인을 이어받습니다.
 * 재설치 판정(`INSTALLED_KEY`)보다 먼저 부릅니다.
 *
 * - Flutter DB가 없으면 아무것도 하지 않습니다. 앱을 지우고 새로 설치했을 때 iOS Keychain에 남은 로그인은
 *   이어받지 않습니다.
 * - 한 번 이어받은 뒤 Flutter 앱이 다시 쓰였으면(되돌리기) 이 앱의 값을 버리고 다시 이어받습니다.
 * - 실패한 몫은 요약만 보고하고 넘어갑니다. 다음 실행에서 다시 하지 않습니다. 그 사이 이 앱에 쌓인 값을
 *   덮어쓰게 되기 때문입니다. 끝나기 전에 앱이 꺼졌을 때만 처음부터 다시 합니다.
 */
export async function importFlutterData({
  database,
  secureStore,
  flutter,
  reporter,
  databaseName = DEFAULT_DATABASE_NAME,
}: FlutterImport): Promise<void> {
  const report: ReportFailure = (step, error) => {
    const { errorType } = crashSummaryOf(error);
    reporter.record({ errorType, code: `flutter_import.${step}` }, stackFramesOf(error));
  };
  try {
    const flags = createDeviceFlags(database);
    const modifiedAt = await flutter.databaseModifiedAt(databaseName);
    const importedAt = Number((await flags.read(IMPORTED_AT_KEY)) ?? 0);
    if (modifiedAt === null || modifiedAt <= importedAt) return;

    const attached = await attachCopy(database, flutter, databaseName, report);
    try {
      const installed = isInstalled(database, attached);
      if (installed) await importSecureValues(secureStore, flutter, report);
      const finish = () => {
        if (installed) flags.writeSync(INSTALLED_KEY, 'true');
        flags.writeSync(IMPORTED_AT_KEY, String(modifiedAt));
      };
      importRows(database, attached, finish, report);
    } finally {
      if (attached) database.execSync('DETACH DATABASE flutter');
      await flutter.deleteDatabaseCopy(databaseName);
    }
  } catch (error) {
    report('start', error);
    giveUp(database);
  }
}

/** 지금까지의 Flutter DB를 이어받은 것으로 칩니다. 이제부터 이 앱에 쓰는 값을 다음 실행이 덮지 않게 합니다(#1806). */
function giveUp(database: Database): void {
  try {
    createDeviceFlags(database).writeSync(IMPORTED_AT_KEY, String(Date.now()));
  } catch {
    // 쓰지 못하는 DB라면 덮일 값도 없습니다.
  }
}

/** 복사본을 `flutter`라는 이름으로 붙입니다. 복사하거나 열지 못하면 false입니다. */
async function attachCopy(
  database: Database,
  flutter: FlutterData,
  databaseName: string,
  report: ReportFailure,
): Promise<boolean> {
  try {
    const copy = await flutter.copyDatabase(databaseName);
    database.runSync('ATTACH DATABASE ? AS flutter', copy);
    return true;
  } catch (error) {
    report('copy', error);
    return false;
  }
}

/**
 * Flutter 앱이 설치 표시를 남겼는지. 표시가 없는 DB의 로그인은 Flutter 앱도 버리므로 이어받지 않습니다.
 * DB가 깨져 읽지 못하면 쓰던 앱으로 보고 로그인만 이어받습니다.
 */
function isInstalled(database: Database, attached: boolean): boolean {
  if (!attached) return true;
  try {
    const flag = database.getFirstSync<{ value: string }>(
      'SELECT value FROM flutter.device_flags WHERE key = ?',
      INSTALLED_KEY,
    );
    return flag?.value === 'true';
  } catch {
    return true;
  }
}

async function importSecureValues(
  secureStore: SecureStore,
  flutter: FlutterData,
  report: ReportFailure,
): Promise<void> {
  for (const key of Object.values(SECURE_KEYS)) {
    try {
      const value = await flutter.readSecureValue(key);
      if (value === null) await secureStore.delete(key);
      else await secureStore.write(key, value);
    } catch (error) {
      report('secure', error);
    }
  }
}

/** 표의 행과 `finish`를 한 번에 씁니다. 행을 옮기지 못하면 이 앱의 행을 그대로 두고 `finish`만 합니다. */
function importRows(
  database: Database,
  attached: boolean,
  finish: () => void,
  report: ReportFailure,
): void {
  if (attached) {
    try {
      database.withTransactionSync(() => {
        replaceRows(database);
        finish();
      });
      return;
    } catch (error) {
      report('rows', error);
    }
  }
  database.withTransactionSync(finish);
}

function replaceRows(database: Database): void {
  const version = database.getFirstSync<{ user_version: number }>('PRAGMA flutter.user_version');
  if (version?.user_version !== SCHEMA_VERSION) throw new UnsupportedFlutterDatabase();

  database.runSync('DELETE FROM cached_responses');
  database.runSync('DELETE FROM diary_drafts');
  database.runSync('DELETE FROM onboarding_inputs');
  database.runSync('DELETE FROM device_flags WHERE key <> ?', CACHE_CONTRACT_VERSION_KEY);
  for (const [table, columns] of Object.entries(IMPORTED_TABLES)) {
    database.runSync(
      `INSERT INTO main.${table} (${columns}) SELECT ${columns} FROM flutter.${table}`,
    );
  }
}
