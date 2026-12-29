import { execFileSync, spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const APP_ROOT = resolve(__dirname, '../../..');

/** 배포본 안의 폴더와 framework. 대역의 dSYM과 framework는 내용이 곧 UUID입니다. */
const PREBUILT = [
  ['core', 'ios-arm64', 'React'],
  ['dependencies', 'ios-arm64', 'ReactNativeDependencies'],
  ['hermes', 'iphoneos', 'hermesvm'],
] as const;

let root: string;

function write(path: string, content: string, mode?: number) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content, { mode });
}

/** 앱에 든 framework와 배포본을 만듭니다. `curl`은 그 배포본을 주고, 받은 주소를 적습니다. */
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'prebuilt-dsyms-'));
  mkdirSync(join(root, 'tool'));
  cpSync(join(APP_ROOT, 'tool/add_prebuilt_dsyms.sh'), join(root, 'tool/add_prebuilt_dsyms.sh'));
  write('node_modules/react-native/package.json', '{"version":"1.2.3"}');
  write('node_modules/hermes-compiler/package.json', '{"version":"4.5.6"}');
  for (const [tarball, folder, name] of PREBUILT) {
    write(`a.xcarchive/Products/Applications/app.app/Frameworks/${name}.framework/${name}`, name);
    write(`remote/${tarball}/${folder}/${name}.framework.dSYM/uuid`, name);
    execFileSync('tar', ['-czf', `../${tarball}.tgz`, folder], {
      cwd: join(root, 'remote', tarball),
    });
  }
  write(
    'bin/curl',
    `#!/usr/bin/env bash
url="\${@: -1}"
case "$url" in *-core-*) f=core ;; *-dependencies-*) f=dependencies ;; *) f=hermes ;; esac
if [[ "$url" == *.sha1 ]]; then shasum "$REMOTE/$f.tgz" | cut -d' ' -f1; exit; fi
echo "$url" >> "$REMOTE/downloads"
cp "$REMOTE/$f.tgz" "$3"
[[ -z "\${CORRUPT:-}" ]] || echo x >> "$3"
`,
    0o755,
  );
  write(
    'bin/dwarfdump',
    `#!/usr/bin/env bash
if [[ -d "$2" ]]; then f="$2/uuid"; else f="$2"; fi
echo "UUID: $(cat "$f") (arm64) $2"
`,
    0o755,
  );
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

function addDsyms(env: Record<string, string> = {}) {
  const { status, stderr } = spawnSync('bash', ['tool/add_prebuilt_dsyms.sh', 'a.xcarchive'], {
    cwd: root,
    encoding: 'utf8',
    env: {
      ...process.env,
      PATH: `${join(root, 'bin')}:${process.env.PATH ?? ''}`,
      REMOTE: join(root, 'remote'),
      ...env,
    },
  });
  return { status, stderr };
}
const hasDsym = (name: string) =>
  existsSync(join(root, `a.xcarchive/dSYMs/${name}.framework.dSYM`));
const downloads = () => readFileSync(join(root, 'remote/downloads'), 'utf8').trim().split('\n');

test('설치된 버전의 dSYM 셋을 archive에 넣고, 다음에는 다시 받지 않습니다', () => {
  expect(addDsyms()).toEqual({ status: 0, stderr: '' });
  expect(PREBUILT.every(([, , name]) => hasDsym(name))).toBe(true);
  expect(downloads()).toEqual([
    expect.stringContaining('/1.2.3/'),
    expect.stringContaining('/1.2.3/'),
    expect.stringContaining('/4.5.6/'),
  ]);

  expect(addDsyms().status).toBe(0);
  expect(downloads()).toHaveLength(3);
});

test('앱에 든 framework와 UUID가 다르면 멈춥니다', () => {
  write('a.xcarchive/Products/Applications/app.app/Frameworks/React.framework/React', '다른 빌드');

  const result = addDsyms();

  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('React의 dSYM이 앱에 든 것과 다릅니다');
  expect(hasDsym('React')).toBe(false);
});

test('checksum이 다르면 보관하지 않고 멈춥니다', () => {
  const result = addDsyms({ CORRUPT: '1' });

  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('checksum이 다릅니다');
  expect(existsSync(join(root, '.local/prebuilt-dsyms/1.2.3/React.framework.dSYM'))).toBe(false);
});
