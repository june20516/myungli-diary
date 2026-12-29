/**
 * 디자인 토큰 계약에서 TypeScript 토큰을 생성합니다.
 * 실행: npm run gen:tokens. `--check`를 주면 쓰지 않고, 커밋된 파일이 최신인지만 봅니다.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { formatSource } from './common/format-source';
import { APP_ROOT, writeOrCheck } from './common/generated-files';
import type { TokenFile } from './tokens/dtcg';
import { generateTokensSource } from './tokens/generate-tokens';
import { loadThemes } from './tokens/themes';

const TOKEN_DIR = resolve(APP_ROOT, '../docs/identity/design/tokens');

async function main(): Promise<void> {
  const themes = loadThemes(
    (fileName) => JSON.parse(readFileSync(resolve(TOKEN_DIR, fileName), 'utf8')) as TokenFile,
  );
  writeOrCheck(
    { 'src/design/tokens/gen/tokens.ts': await formatSource(generateTokensSource(themes)) },
    { check: process.argv.includes('--check') },
  );
}

void main();
