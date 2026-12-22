/**
 * writing이 만든 ARB에서 화면 문구를 생성합니다.
 * 실행: npm run gen:messages. `--check`를 주면 쓰지 않고, 커밋된 파일이 최신인지만 봅니다.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { formatSource } from './common/format-source';
import { APP_ROOT, writeOrCheck } from './common/generated-files';
import {
  type Arb,
  generateLanguageSource,
  generateMessagesType,
} from './messages/generate-messages';

const ARB_DIR = resolve(APP_ROOT, '../docs/identity/writing/generated/arb');
const OUTPUT_DIR = 'src/core/l10n/gen';

const readArb = (language: string) =>
  JSON.parse(readFileSync(resolve(ARB_DIR, `app_${language}.arb`), 'utf8')) as Arb;

async function main(): Promise<void> {
  const template = readArb('ko');
  const files: Record<string, string> = {
    [`${OUTPUT_DIR}/messages-type.ts`]: await formatSource(generateMessagesType(template)),
  };
  for (const language of ['ko', 'en', 'ja']) {
    const source = generateLanguageSource(language, readArb(language), template);
    files[`${OUTPUT_DIR}/${language}.ts`] = await formatSource(source);
  }
  writeOrCheck(files, { check: process.argv.includes('--check') });
}

void main();
