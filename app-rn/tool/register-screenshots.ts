/**
 * E2E 그림을 `docs/artifacts/`에 등록합니다(`docs/workflow.md` §7).
 *
 *   npm run screenshots:register -- <그림 폴더> [--date YYYY-MM-DD] [--decisions D50,D49]
 *   예) npm run screenshots:register -- .local/e2e/ios/screenshots
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { registerScreenshots, ScreenshotError } from './artifacts/register-screenshots';
import { readDecisionIds } from './common/decisions';
import { APP_ROOT } from './common/generated-files';
import type { CoverageIa } from './e2e-coverage/report';

/** RN 이전의 단계 이름(D161). */
const MILESTONE = 'RN';

function main(): void {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { date: { type: 'string' }, decisions: { type: 'string' } },
  });
  const [sourceDir] = positionals;
  if (sourceDir === undefined) throw new ScreenshotError('그림 폴더를 줍니다');
  const ia = JSON.parse(
    readFileSync(resolve(APP_ROOT, '../docs/ia/screens.json'), 'utf8'),
  ) as CoverageIa;
  const ids = registerScreenshots({
    sourceDir: resolve(sourceDir),
    artifactsDir: resolve(APP_ROOT, 'docs/artifacts'),
    date: values.date ?? new Date().toLocaleDateString('sv-SE'),
    milestone: MILESTONE,
    screens: new Map(ia.screens.map(({ id, states }) => [id, states.map((state) => state.id)])),
    decisions: values.decisions?.split(',') ?? [],
    knownDecisions: readDecisionIds(),
  });
  process.stdout.write(`그림 ${String(ids.length)}장 등록: ${ids.join(', ')}\n`);
}

try {
  main();
} catch (error) {
  if (!(error instanceof ScreenshotError)) throw error;
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
