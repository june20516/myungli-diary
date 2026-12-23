import { QueryObserver } from '@tanstack/react-query';

import { FakeCrashReporter } from '../../support/fake-crash-reporter';
import { readFixtureFile } from '../../support/fixture-files';

import type { components } from '@/core/api/gen/schema';
import { createAppQueryClient } from '@/core/query/query-client';
import {
  profileCopyOptions,
  profileOptions,
  showSavedProfile,
} from '@/features/profile/application/profile-queries';

type Profile = components['schemas']['Profile'];

const { profile } = (readFixtureFile('member/updateProfile.json') as { body: { profile: Profile } })
  .body;
const settleAll = () => new Promise((resolve) => setTimeout(resolve, 10));

function setUp(copy: Profile | null) {
  const client = createAppQueryClient(new FakeCrashReporter());
  const repository = {
    copy: jest.fn(() => Promise.resolve(copy)),
    fetch: jest.fn(() => Promise.resolve(profile)),
  };
  return { client, repository };
}

test('사본이 있으면 묻지 않고, 없으면 server에서 받습니다(A18, #312)', async () => {
  const held = setUp({ ...profile, honorific: '바다' });
  expect(await held.client.query(profileOptions(held.repository))).toMatchObject({
    honorific: '바다',
  });
  expect(held.repository.fetch).not.toHaveBeenCalled();

  const empty = setUp(null);
  expect(await empty.client.query(profileOptions(empty.repository))).toEqual(profile);
  expect(await empty.client.query(profileCopyOptions(empty.repository))).toBeNull();
});

test('저장한 프로필은 보고 있는 화면에 바로 보이고, 보지 않는 화면의 값은 만들지 않습니다', async () => {
  const { client, repository } = setUp(profile);
  const saved = { ...profile, honorific: '바다' };
  showSavedProfile(client, saved);
  expect(client.getQueryData(['profile'])).toBeUndefined();

  const screen = new QueryObserver(client, profileOptions(repository));
  screen.subscribe(() => undefined);
  await settleAll();
  expect(screen.getCurrentResult().data).toEqual(profile);
  showSavedProfile(client, saved);
  await settleAll();
  expect(screen.getCurrentResult().data).toEqual(saved);
});

test('이미 읽은 사본도 저장한 값으로 바뀝니다', async () => {
  const { client, repository } = setUp(profile);
  await client.query(profileCopyOptions(repository));
  const saved = { ...profile, honorific: '바다' };
  showSavedProfile(client, saved);
  expect(await client.query(profileCopyOptions(repository))).toEqual(saved);
  expect(repository.copy).toHaveBeenCalledTimes(1);
});
