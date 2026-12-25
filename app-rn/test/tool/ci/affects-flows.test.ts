import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const SCRIPT = join(__dirname, '../../../tool/ci/affects-flows.sh');

const affectsFlows = (...files: string[]): string =>
  execFileSync(SCRIPT, { input: files.join('\n'), encoding: 'utf8' }).trim();

test.each([
  'app-rn/src/app/diary-edit.tsx',
  'app-rn/fixtures/scenarios.json',
  'app-rn/test/flows/today.test.tsx',
  'app-rn/test/support/scenario-app.tsx',
  'app-rn/package-lock.json',
  'app-rn/jest.config.js',
  '.github/workflows/app-rn.yml',
])('%s가 바뀌면 흐름 시험을 돌립니다', (file) => {
  expect(affectsFlows('app-rn/docs/parity.md', file)).toBe('true');
});

test('흐름 시험이 읽지 않는 파일만 바뀌면 돌리지 않습니다', () => {
  expect(
    affectsFlows(
      'app-rn/docs/parity.md',
      'app-rn/.maestro/flows/today.yaml',
      'app-rn/tool/e2e/run.sh',
      'app-rn/test/core/ia/ia.test.ts',
      'server/api/openapi.yaml',
    ),
  ).toBe('false');
});

test('바뀐 파일이 없으면 돌리지 않습니다', () => {
  expect(affectsFlows()).toBe('false');
});
