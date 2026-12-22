/**
 * REST 계약에서 타입과 경로 표를 생성합니다.
 * 실행: npm run gen:api. `--check`를 주면 쓰지 않고, 커밋된 파일이 최신인지만 봅니다.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { generateApiFiles } from './api/generate-api';
import { OPENAPI_PATH } from './api/openapi-spec';
import { APP_ROOT, writeOrCheck } from './common/generated-files';

async function main(): Promise<void> {
  const contract = readFileSync(resolve(APP_ROOT, '..', OPENAPI_PATH), 'utf8');
  writeOrCheck(await generateApiFiles(contract), { check: process.argv.includes('--check') });
}

void main();
