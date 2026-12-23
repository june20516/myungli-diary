import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const REPOSITORY_ROOT = resolve(__dirname, '../../..');

/**
 * 다른 단위의 계약 파일을 읽습니다(예: `docs/ia/screens.json`).
 * 이 함수를 쓰는 시험의 이름은 `*.contract.test.ts(x)`여야 합니다.
 */
export const readContract = (path: ContractPath): string =>
  readContractBytes(path).toString('utf8');

/** 그림처럼 글이 아닌 계약 파일을 읽습니다. */
export const readContractBytes = (path: ContractPath): Buffer =>
  readFileSync(resolve(REPOSITORY_ROOT, path));

type ContractPath = `docs/${string}` | `server/${string}`;
