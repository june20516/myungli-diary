import { globSync } from 'node:fs';
import { join } from 'node:path';

const PROJECT_ROOT = join(__dirname, '..');

/**
 * 앱에 심는 글꼴 파일(프로젝트 기준 경로).
 *
 * 앱은 글꼴을 굵기마다 다른 이름(`Pretendard-Medium`)으로 고릅니다. iOS는 파일 안의 PostScript 이름, Android는 파일
 * 이름을 쓰므로 둘이 같아야 하고, `npm run gen:fonts`가 확인합니다.
 */
export const fontFiles = (): string[] =>
  globSync('assets/fonts/*/*.{otf,ttf}', { cwd: PROJECT_ROOT })
    .sort()
    .map((path) => `./${path}`);
