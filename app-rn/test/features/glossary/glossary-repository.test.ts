import { createAccountData } from '../../support/account-data';
import { openTestDatabase } from '../../support/node-database';

import { OfflineError, TimeoutError, UnexpectedError } from '@/core/api/app-error';
import { prepareDatabase } from '@/core/storage/app-database';
import { createCacheStore } from '@/core/storage/cache-store';
import { createGlossaryRepository } from '@/features/glossary/data/glossary-repository';
import { GlossaryNames } from '@/features/glossary/model/glossary-names';

const BODY = {
  seedVersion: 'v1',
  lang: 'ko',
  values: { ten_god: { pyeongwan: '편관' }, tag: { cheoneul_gwiin: '천을귀인' } },
  meanings: { 'ten_god.pyeongwan': { segments: [{ text: '나를 다그치는 기운이에요.' }] } },
  hanja: { 'ten_god.pyeongwan': '偏官' },
};

const ok = () =>
  new Response(JSON.stringify(BODY), {
    headers: { 'Content-Type': 'application/json', ETag: '"g1"' },
  });
const notModified = () => new Response(null, { status: 304 });
const fail = (error: Error) => () => {
  throw error;
};
const offline = fail(new OfflineError());

/** `answers`를 차례로 답하고, 넘으면 마지막을 되풀이합니다. */
function setUp(answers: (() => Response)[], database = openTestDatabase()) {
  let calls = 0;
  const data = createAccountData(() => {
    const answer = answers[Math.min(calls, answers.length - 1)] ?? ok;
    calls += 1;
    return answer();
  }, database);
  const sentEtags = () => data.server.requests.map(({ headers }) => headers.get('If-None-Match'));
  return { ...data, sentEtags, repository: createGlossaryRepository(data) };
}

const stored = async ({ cache }: ReturnType<typeof setUp>) =>
  JSON.parse((await cache.read('glossary', 'ko')) ?? 'null') as unknown;

test('처음에는 받아서 ETag와 함께 캐시에 둡니다', async () => {
  const s = setUp([ok]);

  const names = await s.repository.load('ko');

  expect(s.sentEtags()).toEqual([null]);
  expect(names.nameOf('ten_god.pyeongwan')).toBe('편관');
  expect(names.meaningOf('ten_god.pyeongwan')).toEqual(BODY.meanings['ten_god.pyeongwan']);
  expect(names.hanjaOf('ten_god.pyeongwan')).toBe('偏官');
  expect(await stored(s)).toEqual({ etag: '"g1"', body: BODY });
});

test('캐시가 있으면 If-None-Match를 보내고, 304면 캐시를 씁니다', async () => {
  const s = setUp([ok, notModified]);

  const first = await s.repository.load('ko');
  const second = await s.repository.load('ko');

  expect(s.sentEtags()).toEqual([null, '"g1"']);
  expect(second).toEqual(first);
});

test('언어마다 캐시를 따로 둡니다', async () => {
  const s = setUp([ok]);

  await s.repository.load('ko');
  await s.repository.load('en');

  expect(s.sentEtags()).toEqual([null, null]);
});

test('캐시 쓰기가 실패해도 받은 사전을 돌려주고 보고합니다', async () => {
  const s = setUp([ok]);
  s.database.execSync(
    "CREATE TRIGGER fail BEFORE INSERT ON cached_responses BEGIN SELECT RAISE(ABORT, 'x'); END",
  );

  const names = await s.repository.load('ko');

  expect(names.nameOf('ten_god.pyeongwan')).toBe('편관');
  expect(s.reporter.errors).toHaveLength(1);
  expect(await stored(s)).toBeNull();
});

test.each([
  ['오프라인', new OfflineError()],
  ['시간 초과', new TimeoutError()],
])('%s: 캐시가 있으면 쓰고, 없으면 그 오류입니다', async (_, error) => {
  const withCache = setUp([ok, fail(error)]);
  await withCache.repository.load('ko');
  expect((await withCache.repository.load('ko')).nameOf('tag.cheoneul_gwiin')).toBe('천을귀인');

  await expect(setUp([fail(error)]).repository.load('ko')).rejects.toBe(error);
});

test('깨진 캐시는 없는 것으로 보고, 온라인이면 새로 받아 고칩니다', async () => {
  const broken = async (answer: () => Response) => {
    const s = setUp([answer]);
    await s.cache.write('glossary', 'ko', '{not json', { access: 'unlocked' });
    return s;
  };
  const online = await broken(ok);
  expect((await online.repository.load('ko')).nameOf('ten_god.pyeongwan')).toBe('편관');
  expect(online.sentEtags()).toEqual([null]);
  expect(await stored(online)).toEqual({ etag: '"g1"', body: BODY });

  await expect((await broken(offline)).repository.load('ko')).rejects.toThrow(OfflineError);
});

test('옛 계약으로 저장한, 필드가 빠진 캐시는 앱을 열 때 버려져 새로 받습니다(AQ7-R3)', async () => {
  const database = openTestDatabase();
  const oldBody: Partial<typeof BODY> = { ...BODY };
  delete oldBody.hanja;
  await createCacheStore(database, 'account-1').write(
    'glossary',
    'ko',
    JSON.stringify({ etag: '"g1"', body: oldBody }),
    { access: 'unlocked' },
  );

  prepareDatabase(database, 'new-contract');
  const s = setUp([ok], database);

  expect((await s.repository.load('ko')).hanjaOf('ten_god.pyeongwan')).toBe('偏官');
  expect(s.sentEtags()).toEqual([null]);
});

test('캐시 없이 304를 받으면 UnexpectedError입니다', async () => {
  await expect(setUp([notModified]).repository.load('ko')).rejects.toThrow(UnexpectedError);
});

describe('GlossaryNames', () => {
  const names = new GlossaryNames({
    ...BODY,
    values: { ...BODY.values, tag: { 'ten_god_rush.bigyeop': '비겁 몰림' } },
  });

  test('첫 점에서 범주와 값을 나눕니다', () => {
    expect(names.nameOf('ten_god.pyeongwan')).toBe('편관');
    expect(names.nameOf('tag.ten_god_rush.bigyeop')).toBe('비겁 몰림');
    expect(names.valueName('ten_god', 'pyeongwan')).toBe('편관');
  });

  test.each(['tag.unknown', 'unknown.pyeongwan', 'pyeongwan', '', 'tag.toString', 'toString.x'])(
    '모르는 id(%p)는 null입니다',
    (termId) => {
      expect(names.nameOf(termId)).toBeNull();
      expect(names.meaningOf(termId)).toBeNull();
      expect(names.hanjaOf(termId)).toBeNull();
    },
  );
});
