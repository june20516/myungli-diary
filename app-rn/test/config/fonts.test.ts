import { existsSync } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';

import { fontFiles } from '../../config/fonts';

import { fontNameOf } from '@/design/text/font-name';
import { bundledFonts } from '@/design/text/gen/bundled-fonts';
import { jaFontFamilies, jaType, koFontFamilies, koType } from '@/design/tokens/gen/tokens';
import type { TypeStyle } from '@/design/tokens/token-types';

const names = fontFiles().map((path) => basename(path, extname(path)));

test('토큰이 쓰는 글꼴은 모두 앱에 심고, 쓰지 않는 글꼴은 심지 않습니다', () => {
  const families = [koFontFamilies, jaFontFamilies].flatMap((group) => [
    ...group.sentence,
    ...group.ui,
    ...group.hanja,
  ]);

  expect(new Set(Object.keys(bundledFonts))).toEqual(
    new Set(families.filter((family) => family !== 'sans-serif')),
  );
});

test('글자 토큰의 굵기마다 글꼴 파일이 있습니다', () => {
  for (const { fontFamily, fontWeight } of [koType, jaType].flatMap(
    (type) => Object.values(type) as TypeStyle[],
  )) {
    expect(names).toContain(fontNameOf(fontFamily, fontWeight));
  }
});

test('글꼴마다 라이선스 파일이 함께 있습니다', () => {
  for (const path of fontFiles()) {
    expect(existsSync(join(__dirname, '../..', dirname(path), 'OFL.txt'))).toBe(true);
  }
});
