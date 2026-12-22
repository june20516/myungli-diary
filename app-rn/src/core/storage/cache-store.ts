import type { components } from '../api/gen/schema';

import type { Database } from './app-database';
import { createDeviceFlags } from './device-flags';

type EvidenceAccess = components['schemas']['EvidenceAccess'];

/**
 * 캐시 종류. 달력과 나의 사주는 사주에서 나온 값이라 규칙 버전이 바뀌면 버립니다.
 * 오늘은 마지막 응답을 오프라인용으로 남기고, 프로필은 저장 응답의 사본입니다(A18).
 */
export type CacheKind = 'calendar' | 'chart' | 'daily' | 'glossary' | 'profile';

const KEY_SEPARATOR = '|';

interface SajuKey {
  fingerprint: string;
  language: string;
}

export function calendarKey(key: SajuKey & { year: number; month: number }): string {
  const month = String(key.month).padStart(2, '0');
  return [key.fingerprint, key.language, `${String(key.year)}-${month}`].join(KEY_SEPARATOR);
}

/** 세운 표가 해마다 바뀌므로 연도 단위입니다. */
export function chartKey(key: SajuKey & { year: number }): string {
  return [key.fingerprint, key.language, String(key.year)].join(KEY_SEPARATOR);
}

/** `date`는 `YYYY-MM-DD`입니다. */
export function dailyKey(key: SajuKey & { date: string }): string {
  return [key.fingerprint, key.language, key.date].join(KEY_SEPARATOR);
}

/** 규칙 버전 기준값을 두는 기기 플래그 키. 규칙 버전은 계정과 무관합니다. */
const RULESET_VERSION_KEY = 'cache.rulesetVersion';

export type CacheStore = ReturnType<typeof createCacheStore>;

/** 한 계정의 응답 캐시. 다른 계정의 행은 읽거나 쓰지 않습니다. */
export function createCacheStore(database: Database, accountId: string) {
  return {
    /** 캐시된 JSON. 없으면 null입니다. */
    async read(kind: CacheKind, key: string): Promise<string | null> {
      const row = await database.getFirstAsync<{ json: string }>(
        'SELECT json FROM cached_responses WHERE account_id = ? AND kind = ? AND cache_key = ?',
        accountId,
        kind,
        key,
      );
      return row?.json ?? null;
    },

    /** 응답을 씁니다. 같은 키면 덮어씁니다. */
    async write(
      kind: CacheKind,
      key: string,
      json: string,
      options: { access: EvidenceAccess; rulesetVersion?: string },
    ): Promise<void> {
      await database.runAsync(
        `INSERT OR REPLACE INTO cached_responses
           (account_id, kind, cache_key, json, ruleset_version, evidence_access, fetched_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        accountId,
        kind,
        key,
        json,
        options.rulesetVersion ?? null,
        options.access,
        Math.floor(Date.now() / 1000),
      );
    },

    /** 사주가 바뀌었을 때 `fingerprint`로 만든 이 계정의 캐시를 모두 지웁니다. */
    async dropFingerprint(fingerprint: string): Promise<void> {
      // 지문은 hex라 LIKE 와일드카드를 담지 않습니다.
      await database.runAsync(
        'DELETE FROM cached_responses WHERE account_id = ? AND cache_key LIKE ?',
        accountId,
        `${fingerprint}${KEY_SEPARATOR}%`,
      );
    },

    /**
     * 응답의 규칙 버전을 기준값과 견줍니다. 다르면 모든 계정의 달력과 나의 사주 캐시를 지우고 true입니다.
     * 처음 부르면 값만 저장하고 false입니다.
     *
     * 새 응답을 쓰기 전에 불러야 합니다. 쓴 뒤에 부르면 방금 쓴 응답까지 지웁니다.
     */
    observeRulesetVersion(version: string): boolean {
      const flags = createDeviceFlags(database);
      let changed = false;
      database.withTransactionSync(() => {
        const stored = flags.readSync(RULESET_VERSION_KEY);
        if (stored === version) return;
        flags.writeSync(RULESET_VERSION_KEY, version);
        if (stored === null) return;
        database.runSync("DELETE FROM cached_responses WHERE kind IN ('calendar', 'chart')");
        changed = true;
      });
      return changed;
    },

    /** `locked`로 받아, 잠금이 풀리면 다시 받아야 하는 이 계정의 키. */
    async lockedKeys(kind: CacheKind): Promise<string[]> {
      const rows = await database.getAllAsync<{ cache_key: string }>(
        `SELECT cache_key FROM cached_responses
         WHERE account_id = ? AND kind = ? AND evidence_access = 'locked'`,
        accountId,
        kind,
      );
      return rows.map((row) => row.cache_key);
    },

    /** 이 계정의 `kind` 캐시에서 `keys`를 지웁니다. 없는 키는 건너뜁니다. */
    async remove(kind: CacheKind, keys: readonly string[]): Promise<void> {
      const placeholders = keys.map(() => '?').join(', ');
      await database.runAsync(
        `DELETE FROM cached_responses
         WHERE account_id = ? AND kind = ? AND cache_key IN (${placeholders})`,
        accountId,
        kind,
        ...keys,
      );
    },

    /**
     * 이 계정의 캐시와 일기 초안을 지웁니다. 온보딩 입력과 기기 플래그는 남깁니다.
     * 로그아웃 정리는 계정 id를 모를 때도 돌아야 하므로 `clearSignedOutData`를 씁니다.
     */
    clearAccount(): void {
      database.withTransactionSync(() => {
        database.runSync('DELETE FROM cached_responses WHERE account_id = ?', accountId);
        database.runSync('DELETE FROM diary_drafts WHERE account_id = ?', accountId);
      });
    },
  };
}
