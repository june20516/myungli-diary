import { copyFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

/** Flutter 앱의 코드(drift, 스키마 4)가 만든 DB 파일입니다. */
const FLUTTER_DATABASE = resolve(__dirname, '../fixtures/database/flutter-v4.sqlite');

/** Flutter DB를 임시 폴더에 복사하고 그 경로를 돌려줍니다. */
export function copyFlutterDatabase(): string {
  const copy = join(mkdtempSync(join(tmpdir(), 'myungli-db-')), 'copy.sqlite');
  copyFileSync(FLUTTER_DATABASE, copy);
  return copy;
}
