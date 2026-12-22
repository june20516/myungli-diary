import { defaultDatabaseDirectory, openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { iosDatabaseDirectory } from '../../../modules/database-backup';
import { contractVersion } from '../api/gen/contract-version';

import { prepareDatabase } from './app-database';

/** 운영 DB 파일 이름. fake 모드는 다른 이름을 써서 운영 DB와 섞이지 않게 합니다. */
export const DEFAULT_DATABASE_NAME = 'myungli_diary';

/**
 * 기기의 DB 파일을 열고 준비합니다. iOS는 기기 백업에서 뺀 폴더에 둡니다.
 * Android는 앱 전체가 백업에서 빠져 있어 기본 위치를 씁니다.
 */
export async function openAppDatabase(name = DEFAULT_DATABASE_NAME): Promise<SQLiteDatabase> {
  const directory = iosDatabaseDirectory ?? (defaultDatabaseDirectory as string);
  const database = await openDatabaseAsync(`${name}.sqlite`, {}, directory);
  prepareDatabase(database, contractVersion);
  return database;
}
