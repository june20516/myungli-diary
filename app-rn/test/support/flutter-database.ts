import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import type { FlutterData } from '../../modules/flutter-data';

import { SECURE_KEYS } from '@/core/storage/secure-store';

/** Flutter 앱의 코드(drift, 스키마 4)가 만든 DB 파일입니다. */
const FLUTTER_DATABASE = resolve(__dirname, '../fixtures/database/flutter-v4.sqlite');

/** Flutter DB를 임시 폴더에 복사하고 그 경로를 돌려줍니다. */
export function copyFlutterDatabase(): string {
  const copy = join(mkdtempSync(join(tmpdir(), 'myungli-db-')), 'copy.sqlite');
  copyFileSync(FLUTTER_DATABASE, copy);
  return copy;
}

/** 기기에 남은 Flutter 앱의 흉내. 부를 때마다 실제 Flutter DB를 새로 복사합니다. */
export class FakeFlutterData implements FlutterData {
  modifiedAt: number | null = 1000;
  secureValues = new Map<string, string>([
    [SECURE_KEYS.refreshToken, 'flutter-token'],
    [SECURE_KEYS.pendingRevocations, '["revoke"]'],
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
