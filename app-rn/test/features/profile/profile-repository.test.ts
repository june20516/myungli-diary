import { createAccountData } from '../../support/account-data';
import { jsonResponse } from '../../support/fake-server';
import { readFixtureFile } from '../../support/fixture-files';

import { OfflineError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { clearSignedOutData } from '@/core/storage/app-database';
import { sajuFingerprint } from '@/core/storage/saju-fingerprint';
import { createProfileRepository } from '@/features/profile/data/profile-repository';

type Profile = components['schemas']['Profile'];
type ProfileResponse = components['schemas']['ProfileResponse'];

const { profile } = (readFixtureFile('member/updateProfile.json') as { body: ProfileResponse })
  .body;
const newBirth = { ...profile.birth, date: { year: 1991, month: 1, day: 2 } };

/** 고친 필드만 덮어 답하는 server. */
function setUp() {
  const state = { offline: false, profile };
  const data = createAccountData(async (request) => {
    if (state.offline) throw new OfflineError();
    if (request.method === 'GET') return jsonResponse(state.profile);
    state.profile = { ...state.profile, ...((await request.json()) as Partial<Profile>) };
    return jsonResponse({ profile: state.profile, warnings: [] });
  });
  const changes: Profile[] = [];
  const repository = createProfileRepository({
    ...data,
    onCopyChanged: (changed) => changes.push(changed),
  });
  return { ...data, state, repository, changes };
}

test('저장한 응답을 사본으로 두고, 로그아웃 정리 뒤에는 없습니다', async () => {
  const { repository, database, changes, server } = setUp();
  expect(await repository.copy()).toBeNull();

  const created = await repository.create({ ...profile, honorific: '하늘' });
  expect(server.requests[0]?.method).toBe('PUT');
  expect(created.profile.honorific).toBe('하늘');
  expect(await repository.copy()).toEqual(created.profile);

  const updated = await repository.update({ honorific: '바다' });
  expect(server.requests[1]?.method).toBe('PATCH');
  expect(await repository.copy()).toEqual(updated.profile);
  expect(changes.map(({ honorific }) => honorific)).toEqual(['하늘', '바다']);

  clearSignedOutData(database);
  expect(await repository.copy()).toBeNull();
});

test('server의 프로필을 받아 사본으로 둡니다(#312)', async () => {
  const { repository } = setUp();
  expect(await repository.fetch()).toEqual(profile);
  expect(await repository.copy()).toEqual(profile);
});

describe('출생 정보 바꾸기(A62)', () => {
  async function setUpWithCache() {
    const s = setUp();
    await s.repository.fetch();
    const oldKey = `${await sajuFingerprint(profile)}|ko|2026`;
    await s.cache.write('chart', oldKey, '{}', { access: 'locked' });
    return { ...s, readOld: () => s.cache.read('chart', oldKey) };
  }

  test('사주가 바뀌면 옛 사주의 캐시를 지웁니다', async () => {
    const { repository, readOld, server } = await setUpWithCache();
    await repository.changeBirth(newBirth);
    expect(await readOld()).toBeNull();
    expect(server.requests).toHaveLength(2);
  });

  test('사주가 그대로면 캐시를 남깁니다', async () => {
    const { repository, readOld } = await setUpWithCache();
    await repository.changeBirth(profile.birth);
    expect(await readOld()).toBe('{}');
  });

  test('저장이 실패하면 사본도 캐시도 그대로입니다', async () => {
    const { repository, readOld, state } = await setUpWithCache();
    state.offline = true;
    await expect(repository.changeBirth(newBirth)).rejects.toThrow(OfflineError);
    expect(await repository.copy()).toEqual(profile);
    expect(await readOld()).toBe('{}');
  });

  test('캐시를 지우지 못해도 저장은 성공이고 보고만 합니다', async () => {
    const { repository, database, reporter } = await setUpWithCache();
    database.execSync(
      "CREATE TRIGGER fail BEFORE DELETE ON cached_responses BEGIN SELECT RAISE(ABORT, 'x'); END",
    );
    // 사본을 덮어쓰는 것은 DELETE trigger에 걸리지 않습니다(recursive_triggers 꺼짐).
    expect((await repository.changeBirth(newBirth)).profile.birth).toEqual(newBirth);
    expect(reporter.errors).toHaveLength(1);
  });
});
