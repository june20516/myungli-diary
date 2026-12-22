import { readFileSync } from 'node:fs';

import { checkOrPending, PENDING_CHECKS } from './pending-checks';
import { testFiles } from './test-files';

const PENDING = { 화면: { reason: '4-3에서 구현', failure: '화면 없음' } };
const fail = (message: string) => () => {
  throw new Error(message);
};

describe('checkOrPending', () => {
  test('목록에 없으면 확인을 그대로 돌립니다', async () => {
    await expect(checkOrPending('다른 화면', fail('깨짐'), PENDING)).rejects.toThrow('깨짐');
  });

  test('목록에 있고 기대한 이유로 실패하면 통과합니다', async () => {
    await expect(checkOrPending('화면', fail('화면 없음'), PENDING)).resolves.toBeUndefined();
  });

  test('목록에 있는데 통과하면 목록에서 지우라고 실패합니다', async () => {
    await expect(checkOrPending('화면', () => undefined, PENDING)).rejects.toThrow('지우세요');
  });

  test('목록에 있는데 다른 이유로 실패하면 그 이유를 알립니다', async () => {
    await expect(checkOrPending('화면', fail('오타'), PENDING)).rejects.toThrow('오타');
  });
});

test('대기 목록의 이름은 모두 시험에서 쓰입니다', () => {
  const sources = testFiles().map((file) => readFileSync(file, 'utf8'));
  const unused = Object.keys(PENDING_CHECKS).filter(
    (name) => !sources.some((source) => source.includes(name)),
  );

  expect(unused).toEqual([]);
});
