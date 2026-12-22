import type { SQLiteDatabase } from 'expo-sqlite';

/** 저장소가 쓰는 SQLite 기능. 시험은 Node의 SQLite로 만든 것을 넘깁니다. */
export type Database = Pick<
  SQLiteDatabase,
  | 'execSync'
  | 'getAllAsync'
  | 'getFirstAsync'
  | 'getFirstSync'
  | 'runAsync'
  | 'runSync'
  | 'withTransactionSync'
>;

/**
 * 스키마 판(`PRAGMA user_version`). Flutter 앱이 마지막으로 쓴 판과 표가 같아,
 * 이어받은 DB 파일을 그대로 엽니다(계획 3-7-2).
 */
export const SCHEMA_VERSION = 4;

// 시각(`…_at`)은 unix 초입니다.
const SCHEMA = `
-- server 응답 캐시. kind는 CacheKind, ruleset_version은 응답을 만든 규칙 버전(없으면 NULL)입니다.
CREATE TABLE cached_responses (
  account_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  cache_key TEXT NOT NULL,
  json TEXT NOT NULL,
  ruleset_version TEXT,
  evidence_access TEXT NOT NULL,
  fetched_at INTEGER NOT NULL,
  PRIMARY KEY (account_id, kind, cache_key)
);
-- 일기 초안. 새 일기의 diary_id는 ''입니다.
-- 고른 오늘의 질문(guide_…)은 두 열이 함께 있거나 함께 NULL이고(A115), 질문을 떼면 guide_detached가 1입니다(D116).
CREATE TABLE diary_drafts (
  account_id TEXT NOT NULL,
  date TEXT NOT NULL,
  diary_id TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  guide_message_key TEXT,
  guide_variant TEXT,
  guide_detached INTEGER NOT NULL DEFAULT 0 CHECK (guide_detached IN (0, 1)),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (account_id, date, diary_id)
);
-- 온보딩 입력. 로그인 전에 쓰므로 계정 없이 한 행입니다.
CREATE TABLE onboarding_inputs (
  id INTEGER NOT NULL DEFAULT 1 PRIMARY KEY CHECK (id = 1),
  json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
-- 기기 단위 플래그. 계정과 무관합니다.
CREATE TABLE device_flags (
  key TEXT NOT NULL PRIMARY KEY,
  value TEXT NOT NULL
);
PRAGMA user_version = ${String(SCHEMA_VERSION)};
`;

/** 응답 캐시를 쓴 앱의 계약 판을 담는 기기 플래그 키. */
export const CACHE_CONTRACT_VERSION_KEY = 'cache.contractVersion';

/**
 * 연 DB를 쓸 수 있게 준비합니다. 새 파일이면 표를 만듭니다.
 *
 * 응답 캐시가 지금 계약(`contractVersion`)으로 쓴 것이 아니면 모두 비웁니다. 옛 모양의 응답을 화면이 그리지
 * 않게 하는 것이고, Flutter 앱에서 이어받은 캐시도 판이 적혀 있지 않아 여기서 비워집니다(AQ7-R3).
 */
export function prepareDatabase(database: Database, contractVersion: string): void {
  database.withTransactionSync(() => {
    createSchemaIfNew(database);
    dropResponsesOfOtherContract(database, contractVersion);
  });
}

function createSchemaIfNew(database: Database): void {
  const version = database.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  if (version?.user_version === SCHEMA_VERSION) return;
  if (version?.user_version !== 0) {
    throw new Error(`모르는 DB 스키마 판입니다: ${String(version?.user_version)}`);
  }
  database.execSync(SCHEMA);
}

function dropResponsesOfOtherContract(database: Database, contractVersion: string): void {
  const stored = database.getFirstSync<{ value: string }>(
    'SELECT value FROM device_flags WHERE key = ?',
    CACHE_CONTRACT_VERSION_KEY,
  );
  if (stored?.value === contractVersion) return;
  database.runSync('DELETE FROM cached_responses');
  database.runSync(
    'INSERT OR REPLACE INTO device_flags (key, value) VALUES (?, ?)',
    CACHE_CONTRACT_VERSION_KEY,
    contractVersion,
  );
}

/**
 * 로그아웃 정리. 모든 계정의 캐시, 일기 초안과 온보딩 입력을 지우고 기기 플래그는 남깁니다.
 *
 * 기기에는 한 번에 한 계정만 로그인하므로, 계정 id를 몰라도(이번 실행에서 내 정보를 받기 전에 로그아웃된 경우)
 * 이전 계정의 흔적이 다음 계정에게 보이지 않게 모두 지웁니다.
 */
export function clearSignedOutData(database: Database): void {
  deleteAllRows(database, ['cached_responses', 'diary_drafts', 'onboarding_inputs']);
}

/** 계정 합치기 뒤 정리(계약 `mergeAccounts`). 로그아웃 정리와 같고 온보딩 입력만 남깁니다. */
export function clearAccountData(database: Database): void {
  deleteAllRows(database, ['cached_responses', 'diary_drafts']);
}

/** 모든 표를 비웁니다. fake 모드가 시작할 때 시나리오가 섞이지 않게 씁니다. */
export function clearAll(database: Database): void {
  deleteAllRows(database, [
    'cached_responses',
    'diary_drafts',
    'onboarding_inputs',
    'device_flags',
  ]);
}

// 동기 transaction이라 다른 쿼리가 끼어들지 않습니다(expo-sqlite의 비동기 transaction은 끼어들 수 있음).
function deleteAllRows(database: Database, tables: readonly string[]): void {
  database.withTransactionSync(() => {
    for (const table of tables) database.runSync(`DELETE FROM ${table}`);
  });
}
