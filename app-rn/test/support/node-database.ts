import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import { type Database, prepareDatabase } from '@/core/storage/app-database';

/** 시험용 DB. 기기의 expo-sqlite 대신 Node에 든 SQLite로 같은 SQL을 돌립니다. */
export type NodeDatabase = Database & { close(): void };

/** `path`를 주지 않으면 메모리 DB입니다. 표는 만들지 않습니다. */
export function openNodeDatabase(path = ':memory:'): NodeDatabase {
  const sqlite = new DatabaseSync(path);
  const all = (sql: string, params: SQLInputValue[]) => sqlite.prepare(sql).all(...params);
  const run = (sql: string, params: SQLInputValue[]) => {
    const { changes, lastInsertRowid } = sqlite.prepare(sql).run(...params);
    return { changes: Number(changes), lastInsertRowId: Number(lastInsertRowid) };
  };

  const database = {
    execSync: (sql: string) => {
      sqlite.exec(sql);
    },
    runSync: (sql: string, ...params: SQLInputValue[]) => run(sql, params),
    getFirstSync: (sql: string, ...params: SQLInputValue[]) => all(sql, params)[0] ?? null,
    runAsync: async (sql: string, ...params: SQLInputValue[]) => Promise.resolve(run(sql, params)),
    getFirstAsync: async (sql: string, ...params: SQLInputValue[]) =>
      Promise.resolve(all(sql, params)[0] ?? null),
    getAllAsync: async (sql: string, ...params: SQLInputValue[]) =>
      Promise.resolve(all(sql, params)),
    withTransactionSync: (task: () => void) => {
      sqlite.exec('BEGIN');
      try {
        task();
        sqlite.exec('COMMIT');
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
    close: () => {
      sqlite.close();
    },
  };
  // 저장소는 매개변수를 늘어놓는 모양으로만 부르므로 expo-sqlite의 나머지 overload는 흉내 내지 않습니다.
  return database as unknown as NodeDatabase;
}

/** 표까지 만든 메모리 DB. */
export function openTestDatabase(): NodeDatabase {
  const database = openNodeDatabase();
  prepareDatabase(database, 'test');
  return database;
}

/** 표의 행 수. */
export const countRows = (database: Database, table: string): number =>
  database.getFirstSync<{ count: number }>(`SELECT count(*) AS count FROM ${table}`)?.count ?? 0;
