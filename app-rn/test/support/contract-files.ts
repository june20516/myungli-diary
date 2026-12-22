import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const REPOSITORY_ROOT = resolve(__dirname, '../../..');

/**
 * 다른 단위의 계약 파일을 읽습니다(예: `docs/ia/screens.json`).
 * 이 함수를 쓰는 시험의 이름은 `*.contract.test.ts(x)`여야 합니다.
 */
export function readContract(path: `docs/${string}` | `server/${string}`): string {
  return readFileSync(resolve(REPOSITORY_ROOT, path), 'utf8');
}
