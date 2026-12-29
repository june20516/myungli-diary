import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import prod from '../../../config/env/prod.json';
import staging from '../../../config/env/staging.json';

const APP_ROOT = resolve(__dirname, '../../..');

let root: string;
let app: string;

const git = (...args: string[]) =>
  execFileSync(
    'git',
    ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args],
    {
      cwd: app,
      stdio: 'pipe',
    },
  );

/** 저장소와 원격을 대신하는 폴더에 guard를 두고, main이 원격과 같은 상태로 시작합니다. */
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'release-guard-'));
  app = join(root, 'app');
  mkdirSync(join(app, 'tool'), { recursive: true });
  cpSync(join(APP_ROOT, 'tool/common'), join(app, 'tool/common'), { recursive: true });
  cpSync(join(APP_ROOT, 'config/env'), join(app, 'config/env'), { recursive: true });
  execFileSync('git', ['init', '-q', '--bare', join(root, 'origin.git')]);
  git('init', '-q', '-b', 'main');
  git('add', '.');
  git('commit', '-qm', 'main');
  git('remote', 'add', 'origin', join(root, 'origin.git'));
  git('push', '-q', 'origin', 'main');
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

interface Artifact {
  readonly url: string;
  readonly channel: string;
  readonly bundle?: string;
  readonly extra?: object;
}

function guard({ url, channel, bundle = 'bundle', extra }: Artifact) {
  const config = join(root, 'app.config');
  const bundleFile = join(root, 'main.jsbundle');
  writeFileSync(config, JSON.stringify({ extra: { apiBaseUrl: url, ...extra } }));
  writeFileSync(bundleFile, bundle);
  const { status, stdout, stderr } = spawnSync(
    'bash',
    [
      '-c',
      'source tool/common/release-guard.sh; guard_release "$@"',
      '_',
      config,
      channel,
      bundleFile,
    ],
    { cwd: app, encoding: 'utf8' },
  );
  return { passed: status === 0, stdout: stdout.trim(), stderr };
}

const PROD = { url: prod.API_BASE_URL, channel: 'prod' };
const STAGING = { url: staging.API_BASE_URL, channel: 'staging' };

test('main의 승격 커밋에서 만든 prod를 통과시킵니다', () => {
  expect(guard(PROD)).toMatchObject({ passed: true, stdout: 'prod' });
});

test('staging은 어느 브랜치에서나 통과시킵니다', () => {
  git('switch', '-qc', 'app/feature');

  expect(guard({ ...STAGING, bundle: 'mock-rewarded' })).toMatchObject({
    passed: true,
    stdout: 'staging',
  });
});

test.each([
  ['모르는 server 주소', { ...PROD, url: 'http://localhost:8080' }, 'prod도 staging도'],
  ['환경과 다른 OTA 채널', { ...PROD, channel: 'staging' }, 'OTA 채널'],
  ['OTA 채널 없음', { ...STAGING, channel: '' }, 'OTA 채널'],
  ['빈 번들', { ...PROD, bundle: '' }, 'JS 번들'],
  ['staging 코드가 든 prod', { ...PROD, bundle: 'x mock-rewarded y' }, 'mock-rewarded'],
  ['App Check debug 토큰', { ...STAGING, extra: { appCheckDebugToken: 't' } }, 'App Check'],
])('막습니다: %s', (_, artifact, reason) => {
  const result = guard(artifact);

  expect(result.passed).toBe(false);
  expect(result.stderr).toContain(reason);
});

test('prod는 다른 브랜치, 원격과 다른 main, 고친 것이 남은 main에서 막습니다', () => {
  writeFileSync(join(app, 'edited'), '');
  expect(guard(PROD).stderr).toContain('commit하지 않은');

  git('add', '.');
  git('commit', '-qm', 'local');
  expect(guard(PROD).stderr).toContain('origin/main');

  git('switch', '-qc', 'app/feature');
  expect(guard(PROD).stderr).toContain('현재 브랜치: app/feature');
});
