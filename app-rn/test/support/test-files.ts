import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const TEST_ROOT = resolve(__dirname, '..');

/** `test/` 아래의 모든 시험 파일. */
export function testFiles(): string[] {
  return readdirSync(TEST_ROOT, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.test\.tsx?$/.test(file))
    .map((file) => join(TEST_ROOT, file));
}
