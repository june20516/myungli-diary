/**
 * 흐름(`test/flows`, `.maestro/flows`)의 `covers` 선언을 IA와 결정 로그에 대조합니다.
 *
 *   npm run check:e2e-coverage              기준선보다 줄었으면 실패
 *   npm run check:e2e-coverage -- --update  기준선과 보고서를 지금 결과로 쓰기
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { readDecisionIds } from './common/decisions';
import { APP_ROOT } from './common/generated-files';
import {
  COVER_KINDS,
  CoverageError,
  type CoverDeclaration,
  declarationsInFlow,
  declarationsInTest,
} from './e2e-coverage/declarations';
import {
  type Baseline,
  buildReport,
  type CoverageIa,
  type CoverageReport,
  regressionsFrom,
} from './e2e-coverage/report';

const BASELINE = 'tool/e2e-coverage/baseline.json';
const REPORT = 'docs/artifacts/e2e-coverage.json';
const LABELS = { exits: '경로', states: '상태', decisions: '결정' };

const read = (path: string) => readFileSync(resolve(APP_ROOT, path), 'utf8');
const readJson = (path: string): unknown => JSON.parse(read(path));

function write(path: string, value: unknown): void {
  const output = resolve(APP_ROOT, path);
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, `${JSON.stringify(value, null, 2)}\n`);
}

const declarationsUnder = (
  folder: string,
  suffix: string,
  parse: (source: string, file: string) => CoverDeclaration[],
): CoverDeclaration[] =>
  existsSync(resolve(APP_ROOT, folder))
    ? readdirSync(resolve(APP_ROOT, folder), { recursive: true, encoding: 'utf8' })
        .filter((file) => file.endsWith(suffix))
        .sort()
        .map((file) => join(folder, file))
        .flatMap((file) => parse(read(file), file))
    : [];

const summaryOf = (report: CoverageReport) =>
  COVER_KINDS.map(
    (kind) => `${LABELS[kind]} ${String(report[kind].covered)}/${String(report[kind].total)}`,
  ).join(', ');

function main(): void {
  const report = buildReport({
    ia: readJson('../docs/ia/screens.json') as CoverageIa,
    decisionTargets: readJson('tool/e2e-coverage/decision_targets.json') as string[],
    knownDecisions: readDecisionIds(),
    declarations: [
      ...declarationsUnder('test/flows', '.test.tsx', declarationsInTest),
      ...declarationsUnder('.maestro/flows', '.yaml', declarationsInFlow),
    ],
  });
  if (process.argv.includes('--update')) {
    write(REPORT, { generatedAt: new Date().toISOString(), ...report });
    write(
      BASELINE,
      Object.fromEntries(COVER_KINDS.map((kind) => [kind, { covered: report[kind].covered }])),
    );
  } else {
    const regressions = regressionsFrom(readJson(BASELINE) as Baseline, report);
    if (regressions.length > 0) {
      throw new CoverageError(`E2E 커버리지가 줄었습니다: ${regressions.join(', ')}`);
    }
  }
  process.stdout.write(`E2E 커버리지: ${summaryOf(report)}\n`);
}

try {
  main();
} catch (error) {
  if (!(error instanceof CoverageError)) throw error;
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
