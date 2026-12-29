import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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

test.each([
  ['staging', 'internal', true],
  ['staging', 'alpha', false],
  ['staging', 'beta', false],
  ['staging', 'production', false],
  ['', 'production', false],
  ['prod', 'internal', true],
  ['prod', 'production', true],
])('Play 트랙: %s 빌드를 %s에 올릴 수 있는지 %s', (env, track, allowed) => {
  const { status, stderr } = spawnSync(
    'bash',
    ['-c', 'source tool/common/release-guard.sh; require_track_for_env "$@"', '_', env, track],
    { cwd: app, encoding: 'utf8' },
  );

  expect(status === 0).toBe(allowed);
  if (!allowed) expect(stderr).toContain('internal 트랙에만');
});

/** `gcloud`와 `curl`은 불린 것만 적고 실패합니다. 시험이 스토어에 닿지 않습니다. */
function uploadStagingToPlay(track: string) {
  const bin = join(root, 'bin');
  const calls = join(root, 'calls');
  const config = JSON.stringify({ extra: { apiBaseUrl: STAGING.url } });
  const commands = {
    unzip: `out="\${@: -1}"; echo '${config}' > "$out/app.config"; echo js > "$out/index.android.bundle"`,
    bundletool: `case "$*" in *versionCode*) echo 20 ;; *) echo '{"expo-channel-name":"staging"}' ;; esac`,
    gcloud: `echo gcloud >> '${calls}'; exit 1`,
    curl: `echo curl >> '${calls}'; exit 1`,
  };
  mkdirSync(bin);
  writeFileSync(calls, '');
  for (const [name, body] of Object.entries(commands)) {
    writeFileSync(join(bin, name), `#!/usr/bin/env bash\n${body}\n`, { mode: 0o755 });
  }
  cpSync(join(APP_ROOT, 'tool/upload_play.sh'), join(app, 'tool/upload_play.sh'));
  writeFileSync(join(root, 'app.aab'), 'aab');
  const { status, stderr } = spawnSync(
    'bash',
    ['tool/upload_play.sh', join(root, 'app.aab'), track],
    {
      cwd: app,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${bin}:${process.env.PATH ?? ''}` },
    },
  );
  return { status, stderr, calls: readFileSync(calls, 'utf8').trim() };
}

test('upload_play.sh는 staging 빌드의 공개 트랙 업로드를 토큰을 받기 전에 멈춥니다', () => {
  const result = uploadStagingToPlay('production');

  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('internal 트랙에만');
  expect(result.calls).toBe('');
});

test('upload_play.sh는 staging 빌드의 internal 트랙을 guard에서 막지 않습니다', () => {
  expect(uploadStagingToPlay('internal').calls).toBe('gcloud');
});

describe('iOS 이유 문구', () => {
  /** `nm`은 바이너리 파일의 내용을, `plutil`은 `<키>=<값>` 줄로 적은 Info.plist를 읽습니다. */
  function checkPurposeStrings({ library, plist }: { library: string; plist: string }) {
    const bundle = join(root, 'app.app');
    const framework = join(bundle, 'Frameworks/Share.framework');
    const bin = join(root, 'bin');
    mkdirSync(framework, { recursive: true });
    mkdirSync(bin);
    writeFileSync(join(bundle, 'app'), '_OBJC_CLASS_$_UIView\n');
    writeFileSync(join(framework, 'Share'), `${library}\n`);
    writeFileSync(join(bundle, 'Info.plist'), `${plist}\n`);
    writeFileSync(join(bin, 'nm'), '#!/bin/sh\ncat "$2"\n', { mode: 0o755 });
    writeFileSync(join(bin, 'plutil'), '#!/bin/sh\nsed -n "s/^$2=//p" "$4"\n', { mode: 0o755 });
    const { status, stderr } = spawnSync(
      'bash',
      ['-c', 'source tool/common/release-guard.sh; require_ios_purpose_strings "$1"', '_', bundle],
      {
        cwd: app,
        encoding: 'utf8',
        env: { ...process.env, PATH: `${bin}:${process.env.PATH ?? ''}` },
      },
    );
    return { passed: status === 0, stderr };
  }
  const PHOTOS = '_OBJC_CLASS_$_PHPhotoLibrary';

  test('라이브러리가 사진 API를 참조하는데 문구가 없거나 비면 막습니다', () => {
    const result = checkPurposeStrings({
      library: PHOTOS,
      plist: 'NSPhotoLibraryUsageDescription=',
    });

    expect(result.passed).toBe(false);
    expect(result.stderr).toContain('NSPhotoLibraryUsageDescription가 없습니다');
  });

  test.each([
    ['문구가 있음', PHOTOS, 'NSPhotoLibraryUsageDescription=이유'],
    ['참조하지 않음', '_OBJC_CLASS_$_PHPhotoLibraryOther', ''],
  ])('통과시킵니다: %s', (_, library, plist) => {
    expect(checkPurposeStrings({ library, plist })).toEqual({ passed: true, stderr: '' });
  });
});
