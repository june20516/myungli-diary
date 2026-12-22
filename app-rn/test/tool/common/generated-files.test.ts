import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { writeOrCheck } from '../../../tool/common/generated-files';

const FILES = { 'gen/a.ts': 'a' };
let root: string;
let stderr: jest.SpyInstance;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'generated-files-'));
  stderr = jest.spyOn(process.stderr, 'write').mockReturnValue(true);
});

afterEach(() => {
  rmSync(root, { recursive: true });
  stderr.mockRestore();
  process.exitCode = undefined;
});

test('파일을 쓰고 나면 확인이 통과합니다', () => {
  writeOrCheck(FILES, { check: false, root });
  writeOrCheck(FILES, { check: true, root });

  expect(readFileSync(join(root, 'gen/a.ts'), 'utf8')).toBe('a');
  expect(process.exitCode).toBeUndefined();
});

test('확인은 파일이 없거나 다르면 쓰지 않고 실패로 끝냅니다', () => {
  writeOrCheck(FILES, { check: true, root });
  expect(process.exitCode).toBe(1);

  process.exitCode = undefined;
  writeOrCheck(FILES, { check: false, root });
  writeFileSync(join(root, 'gen/a.ts'), '손으로 고침');
  writeOrCheck(FILES, { check: true, root });

  expect(process.exitCode).toBe(1);
  expect(readFileSync(join(root, 'gen/a.ts'), 'utf8')).toBe('손으로 고침');
  expect(stderr).toHaveBeenCalledWith(expect.stringContaining('gen/a.ts'));
});
