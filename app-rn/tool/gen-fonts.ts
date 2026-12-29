/**
 * 앱에 심는 글꼴이 어떤 글자를 그릴 수 있는지 글꼴 파일의 cmap에서 읽어 표로 만듭니다.
 * RN의 `fontFamily`는 대체 글꼴을 받지 않아, 앱이 이 표로 구간을 나눠 그립니다(`src/design/text/`).
 * 실행: npm run gen:fonts. `--check`를 주면 쓰지 않고, 커밋된 파일이 최신인지만 봅니다.
 */
import { basename, extname, resolve } from 'node:path';

import { type Font, openSync } from 'fontkit';

import { fontFiles } from '../config/fonts';
import {
  type FontFamilyInfo,
  fontNameOf,
  FONT_WEIGHT_NAMES,
  type FontWeight,
} from '../src/design/text/font-name';

import { formatSource } from './common/format-source';
import { APP_ROOT, writeOrCheck } from './common/generated-files';
import { encodeRanges } from './fonts/code-point-ranges';

type FamilyEntry = FontFamilyInfo & { readonly weights: FontWeight[] };

const WEIGHTS = Object.keys(FONT_WEIGHT_NAMES) as FontWeight[];

function readFont(path: string): Font {
  const font = openSync(resolve(APP_ROOT, path));
  if (!('characterSet' in font)) throw new Error(`글꼴 묶음 파일은 쓸 수 없습니다: ${path}`);
  return font;
}

function readFamilies(paths: readonly string[]): Map<string, FamilyEntry> {
  const families = new Map<string, FamilyEntry>();
  for (const path of paths) {
    const font = readFont(path);
    const { postscriptName, characterSet } = font;
    const fileName = basename(path, extname(path));
    const family = familyOf(fileName, path);
    const weight = WEIGHTS.find((candidate) => fontNameOf(family, candidate) === fileName);
    if (postscriptName !== fileName || weight === undefined) {
      throw new Error(`파일 이름, PostScript 이름(${postscriptName}), 굵기가 어긋납니다: ${path}`);
    }

    const coverage = encodeRanges(characterSet);
    const ascent = ratioOf(font.ascent, font);
    const descent = ratioOf(-font.descent, font);
    const entry = families.get(family) ?? { weights: [], coverage, ascent, descent };
    if (entry.coverage !== coverage) throw new Error(`굵기마다 글자 수가 다릅니다: ${path}`);
    if (entry.ascent !== ascent || entry.descent !== descent) {
      throw new Error(`굵기마다 글자 높이가 다릅니다: ${path}`);
    }
    entry.weights.push(weight);
    entry.weights.sort();
    families.set(family, entry);
  }
  return families;
}

const ratioOf = (length: number, { unitsPerEm }: Font): number =>
  Number((length / unitsPerEm).toFixed(4));

/** 굵기가 이름에 섞이지 않은 family 이름. 예: `Pretendard JP` */
function familyOf(fileName: string, path: string): string {
  const regular = readFont(path.replace(/-\w+(\.\w+)$/, `-${FONT_WEIGHT_NAMES['400']}$1`));
  const family = regular.familyName;
  if (!fileName.startsWith(family.replaceAll(' ', ''))) {
    throw new Error(`파일 이름이 family 이름(${family})으로 시작하지 않습니다: ${path}`);
  }
  return family;
}

async function main(): Promise<void> {
  const entries = [...readFamilies(fontFiles())].sort(([a], [b]) => a.localeCompare(b, 'en'));
  const source = `// 생성 코드: npm run gen:fonts. 손으로 고치지 않습니다.
import type { FontFamilyInfo } from '../font-name';

/** 앱에 심은 글꼴. \`coverage\`는 그릴 수 있는 글자의 구간입니다. */
export const bundledFonts: Readonly<Record<string, FontFamilyInfo>> = ${JSON.stringify(Object.fromEntries(entries))};
`;
  writeOrCheck(
    { 'src/design/text/gen/bundled-fonts.ts': await formatSource(source) },
    { check: process.argv.includes('--check') },
  );
}

void main();
