import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROUTES_DIR = join(__dirname, '../../src/app');

/** `src/app`의 화면 파일 이름(확장자 없음). 예: `(tabs)/today`. layout과 `+`로 시작하는 파일은 뺍니다. */
export const screenRoutes: readonly string[] = readdirSync(ROUTES_DIR, {
  recursive: true,
  encoding: 'utf8',
})
  .filter((path) => path.endsWith('.tsx') && !/(^|\/)[_+]/.test(path))
  .map((path) => path.replace(/\.tsx$/, ''))
  .sort();

export const routePath = (name: string): string => join(ROUTES_DIR, `${name}.tsx`);

/** 라우트 파일을 그대로 불러옵니다. */
export const loadRoute = (name: string): object => jest.requireActual<object>(routePath(name));
