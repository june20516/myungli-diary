import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { APP_ROOT } from '../common/generated-files';

/** 라이선스 전문과 고지로 보는 파일 이름. */
const LICENSE_FILE = /^(licen[cs]e|copying|notice)([-.].*)?$/i;

interface PackageInfo {
  readonly license?: string;
  readonly author?: string | { readonly name?: string };
  readonly homepage?: string;
}

/** source map의 원본 경로에서 패키지 폴더를 뽑습니다. 예: `node_modules/a/node_modules/@b/c` */
export function packageFolderOf(source: string): string | null {
  const [folder] = /^.*node_modules\/(?:@[^/]+\/)?[^/]+/.exec(source) ?? [];
  return folder?.slice(folder.indexOf('node_modules/')) ?? null;
}

export const packageNameOf = (folder: string): string =>
  folder.slice(folder.lastIndexOf('node_modules/') + 'node_modules/'.length);

/** 패키지에 든 라이선스와 고지의 전문. 파일이 없으면 `package.json`에 적힌 것으로 대신합니다. */
export function licenseTextOf(folder: string): string {
  const root = join(APP_ROOT, folder);
  const texts = readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isFile() && LICENSE_FILE.test(entry.name))
    .map(({ name }) => name)
    .sort()
    .map((name) => readFileSync(join(root, name), 'utf8').replaceAll('\r\n', '\n').trim());
  return texts.length > 0 ? texts.join('\n\n') : declaredLicenseOf(root, folder);
}

function declaredLicenseOf(root: string, folder: string): string {
  const { license, author, homepage } = JSON.parse(
    readFileSync(join(root, 'package.json'), 'utf8'),
  ) as PackageInfo;
  if (!license) throw new Error(`라이선스를 알 수 없습니다: ${folder}`);
  const holder = typeof author === 'string' ? author : author?.name;
  return [`License: ${license}`, holder && `Author: ${holder}`, homepage]
    .filter(Boolean)
    .join('\n');
}

export const isInstalled = (folder: string): boolean =>
  existsSync(join(APP_ROOT, folder, 'package.json'));
