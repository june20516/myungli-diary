import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export const APP_ROOT = resolve(__dirname, '../..');

/** 생성한 파일을 씁니다. `check`면 쓰지 않고, 커밋된 내용과 다르면 실패로 끝냅니다. 키는 `root` 기준 경로입니다. */
export function writeOrCheck(
  files: Record<string, string>,
  { check, root = APP_ROOT }: { check: boolean; root?: string },
): void {
  const stale = Object.entries(files).filter(([path, source]) => {
    const output = resolve(root, path);
    return !existsSync(output) || readFileSync(output, 'utf8') !== source;
  });
  if (check) {
    if (stale.length === 0) return;
    process.stderr.write(
      `생성 코드가 계약과 다릅니다. 다시 생성해 커밋하세요:\n${stale.map(([path]) => `  ${path}\n`).join('')}`,
    );
    process.exitCode = 1;
    return;
  }
  for (const [path, source] of stale) {
    const output = resolve(root, path);
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, source);
  }
}
