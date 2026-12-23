/**
 * 오픈소스 라이선스 화면에 보일 목록을 만듭니다(A61, A200).
 *
 * npm 패키지는 앱의 JS 번들에 실제로 들어간 것과 직접 의존하는 것입니다. 번들은 `expo export`의 source map에서
 * 알아냅니다. 여기에 앱에 심은 글꼴과 도시 자료(GeoNames)의 고지를 더합니다.
 *
 * 실행: npm run gen:licenses(번들을 만듭니다). `--check`를 주면 번들을 만들지 않고, 적어 둔 패키지의 전문과 직접
 * 의존하는 패키지가 빠지지 않았는지만 봅니다.
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import type { License } from '../src/core/licenses/license';

import { APP_ROOT, writeOrCheck } from './common/generated-files';
import {
  isInstalled,
  licenseTextOf,
  packageFolderOf,
  packageNameOf,
} from './licenses/npm-licenses';

const OUTPUT = 'src/core/licenses/gen/licenses.json';
const PACKAGES = 'tool/licenses/bundled-packages.json';
const EXPORT_DIR = '.local/licenses-bundle';
const FONTS_DIR = 'assets/fonts';

const read = (path: string): string => readFileSync(join(APP_ROOT, path), 'utf8');

function directDependencies(): string[] {
  const { dependencies } = JSON.parse(read('package.json')) as {
    dependencies: Record<string, string>;
  };
  return Object.keys(dependencies).map((name) => `node_modules/${name}`);
}

/** 두 플랫폼의 번들에 들어간 패키지의 폴더. */
function bundledFolders(): string[] {
  rmSync(join(APP_ROOT, EXPORT_DIR), { recursive: true, force: true });
  execFileSync(
    'npx',
    [
      ...['expo', 'export', '--platform', 'ios', '--platform', 'android'],
      ...['--source-maps', '--no-bytecode', '--output-dir', EXPORT_DIR],
    ],
    {
      cwd: APP_ROOT,
      stdio: 'inherit',
      env: { ...process.env, BUILD_MODE: 'release', FIREBASE_ENV: 'prod' },
    },
  );
  const maps = readdirSync(join(APP_ROOT, EXPORT_DIR), {
    recursive: true,
    encoding: 'utf8',
  }).filter((path) => path.endsWith('.map'));
  if (maps.length < 2) throw new Error(`두 플랫폼의 source map이 없습니다: ${EXPORT_DIR}`);
  const folders = maps
    .flatMap((path) => sourcesOf(JSON.parse(read(join(EXPORT_DIR, path))) as SourceMap))
    .flatMap((source) => packageFolderOf(source) ?? []);
  if (folders.length === 0) throw new Error('source map에서 패키지를 찾지 못했습니다.');
  return folders;
}

interface SourceMap {
  readonly sources?: readonly string[];
  /** Metro는 모듈마다 나눠 적습니다. */
  readonly sections?: readonly { readonly map: SourceMap }[];
}

const sourcesOf = ({ sources = [], sections = [] }: SourceMap): string[] => [
  ...sources,
  ...sections.flatMap(({ map }) => sourcesOf(map)),
];

/** 글꼴마다 폴더의 OFL 전문과 고지. 이름은 글꼴 파일의 앞부분에서 읽습니다. */
function fontLicenses(): License[] {
  return readdirSync(join(APP_ROOT, FONTS_DIR)).map((folder) => {
    const files = readdirSync(join(APP_ROOT, FONTS_DIR, folder)).sort();
    const font = files.find((file) => /\.(ttf|otf)$/.test(file));
    const texts = ['OFL.txt', 'NOTICE.txt'].filter((file) => files.includes(file));
    if (!font || texts.length === 0) throw new Error(`글꼴이나 라이선스가 없습니다: ${folder}`);
    return {
      name: spaced(font.replace(/-.*$/, '')),
      text: texts.map((file) => read(join(FONTS_DIR, folder, file)).trim()).join('\n\n-----\n\n'),
    };
  });
}

/** `ZenMaruGothic` → `Zen Maru Gothic`, `PretendardJP` → `Pretendard JP` */
const spaced = (name: string): string => name.replace(/([a-z])([A-Z])/g, '$1 $2');

/** 이름이 같은 패키지가 여러 버전이면 전문이 다른 것만 이어 붙입니다. */
function packageLicenses(folders: readonly string[]): License[] {
  const texts = new Map<string, Set<string>>();
  for (const folder of folders) {
    const name = packageNameOf(folder);
    texts.set(name, (texts.get(name) ?? new Set()).add(licenseTextOf(folder)));
  }
  return [...texts].map(([name, all]) => ({ name, text: [...all].join('\n\n-----\n\n') }));
}

function main(): void {
  const isCheck = process.argv.includes('--check');
  const known = isCheck ? (JSON.parse(read(PACKAGES)) as string[]) : bundledFolders();
  const folders = [...new Set([...known, ...directDependencies()])]
    .filter(isInstalled)
    .sort((a, b) => a.localeCompare(b, 'en'));
  const licenses = [
    ...packageLicenses(folders),
    ...fontLicenses(),
    { name: 'GeoNames', text: read('assets/licenses/geonames.txt').trim() },
  ].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
  writeOrCheck(
    {
      [PACKAGES]: `${JSON.stringify(folders, null, 2)}\n`,
      [OUTPUT]: `${JSON.stringify(licenses, null, 1)}\n`,
    },
    { check: isCheck },
  );
}

main();
