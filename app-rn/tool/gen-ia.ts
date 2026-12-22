/**
 * IA 계약에서 화면 목록을 생성합니다.
 * 실행: npm run gen:ia. `--check`를 주면 쓰지 않고, 커밋된 파일이 최신인지만 봅니다.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { formatSource } from './common/format-source';
import { APP_ROOT, writeOrCheck } from './common/generated-files';
import { generateIaSource, IA_PATH, type IaContract } from './ia/generate-ia';

async function main(): Promise<void> {
  const contract = JSON.parse(readFileSync(resolve(APP_ROOT, '..', IA_PATH), 'utf8')) as IaContract;
  writeOrCheck(
    { 'src/core/ia/gen/ia-screens.ts': await formatSource(generateIaSource(contract)) },
    { check: process.argv.includes('--check') },
  );
}

void main();
