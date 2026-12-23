import { FakeCrashReporter } from '../../support/fake-crash-reporter';
import { FakePush } from '../../support/fake-push';
import { openTestDatabase } from '../../support/node-database';
import { signedInTokens } from '../../support/signed-in-tokens';

import { createDeviceFlags, REGISTERED_DEVICE_ID_KEY } from '@/core/storage/device-flags';
import { cleanOnSignOut } from '@/shell/entry/sign-out-cleaner';

const settle = () => new Promise((resolve) => setTimeout(resolve, 10));

async function setUp() {
  const database = openTestDatabase();
  const flags = createDeviceFlags(database);
  await flags.write(REGISTERED_DEVICE_ID_KEY, 'device-1');
  const tokens = signedInTokens();
  const push = new FakePush();
  const reporter = new FakeCrashReporter();
  const releaseForSignOut = jest.fn();
  const registrar = { stop: jest.fn(), entryChanged: jest.fn(), releaseForSignOut };
  cleanOnSignOut({ tokens, database, flags, registrar, push, reporter });
  return { database, flags, tokens, push, reporter, releaseForSignOut };
}

test('로그아웃하면 등록을 잊고 저장한 기기 id와 FCM 토큰을 지웁니다', async () => {
  const { flags, tokens, push, reporter, releaseForSignOut } = await setUp();
  await tokens.signOut();
  await settle();
  expect(releaseForSignOut).toHaveBeenCalledTimes(1);
  expect(await flags.read(REGISTERED_DEVICE_ID_KEY)).toBeNull();
  expect(push.deletedTokens).toBe(1);
  expect(reporter.errors).toEqual([]);
});

test('한 단계가 실패해도 보고하고 나머지를 지웁니다', async () => {
  const { database, flags, tokens, push, reporter } = await setUp();
  database.execSync('DROP TABLE diary_drafts');
  await tokens.signOut();
  await settle();
  expect(reporter.errors).toHaveLength(1);
  expect(await flags.read(REGISTERED_DEVICE_ID_KEY)).toBeNull();
  expect(push.deletedTokens).toBe(1);
});

test('약관 동의가 필요하다는 알림에는 아무것도 지우지 않습니다', async () => {
  const { flags, tokens, push } = await setUp();
  tokens.notifyConsentRequired();
  await settle();
  expect(push.deletedTokens).toBe(0);
  expect(await flags.read(REGISTERED_DEVICE_ID_KEY)).toBe('device-1');
});
