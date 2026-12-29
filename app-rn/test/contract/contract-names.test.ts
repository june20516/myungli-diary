import { readFileSync } from 'node:fs';
import { relative } from 'node:path';

import { TEST_ROOT, testFiles } from '../support/test-files';

/** 계약을 읽는 도움 함수를 가져오거나, 저장소의 계약 경로를 직접 씁니다. */
const READS_CONTRACT = /from '[^']*support\/contract-files'|['"`](?:\.\.\/)+(?:docs|server)\//;

const isNamedContract = (file: string) => /\.contract\.test\.tsx?$/.test(file);

// 계약 변경을 따라잡을 때 `npm run test:contract`만 돌립니다. 이름이 어긋나면 깨진 계약을 놓칩니다.
test('계약을 읽는 시험만 이름이 *.contract.test입니다', () => {
  const mismatched = testFiles()
    // 이 파일은 아래 예문이 계약 경로를 담고 있어 뺍니다.
    .filter((file) => file !== __filename)
    .filter((file) => isNamedContract(file) !== READS_CONTRACT.test(readFileSync(file, 'utf8')))
    .map((file) => relative(TEST_ROOT, file));

  expect(mismatched).toEqual([]);
});

test.each([
  ["import { readContract } from '../support/contract-files';", true],
  ["readFileSync('../docs/ia/screens.json')", true],
  ["import { readBuildEnv } from '../../config/build-env';", false],
])('계약을 읽는 코드를 가려냅니다: %s', (source, expected) => {
  expect(READS_CONTRACT.test(source)).toBe(expected);
});
