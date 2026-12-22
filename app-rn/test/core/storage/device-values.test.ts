import type * as nodeCrypto from 'node:crypto';

import * as SecureStorage from 'expo-secure-store';

import { openTestDatabase } from '../../support/node-database';

import { clearSignedOutData } from '@/core/storage/app-database';
import { createDeviceFlags, INSTALLATION_ID_KEY } from '@/core/storage/device-flags';
import { installationId } from '@/core/storage/installation-id';
import { fingerprintCanonicalJson, sajuFingerprint } from '@/core/storage/saju-fingerprint';
import { deviceSecureStore } from '@/core/storage/secure-store';

jest.mock('expo-crypto', () => {
  const crypto = jest.requireActual<typeof nodeCrypto>('node:crypto');
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    digestStringAsync: (_: string, text: string) =>
      Promise.resolve(crypto.createHash('sha256').update(text).digest('hex')),
    randomUUID: () => crypto.randomUUID(),
  };
});

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'this-device',
  setItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

describe('기기 플래그', () => {
  test('쓴 값을 읽고, 없는 키는 null입니다', async () => {
    const flags = createDeviceFlags(openTestDatabase());

    expect(await flags.read('k')).toBeNull();
    await flags.write('k', 'v');
    await flags.write('k', 'w');
    expect(await flags.read('k')).toBe('w');
    await flags.remove('k');
    expect(await flags.read('k')).toBeNull();
  });

  test('불리언은 없으면 false입니다', async () => {
    const flags = createDeviceFlags(openTestDatabase());

    expect(await flags.readBoolean('b')).toBe(false);
    await flags.writeBoolean('b', true);
    expect(await flags.readBoolean('b')).toBe(true);
  });

  test('로그아웃 정리 뒤에도 남습니다', async () => {
    const database = openTestDatabase();
    const flags = createDeviceFlags(database);
    await flags.write('k', 'v');

    clearSignedOutData(database);

    expect(await flags.read('k')).toBe('v');
  });
});

describe('설치 id', () => {
  const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

  test('처음 읽으면 UUID v4를 만들고, 다음에도 같은 값입니다', async () => {
    const flags = createDeviceFlags(openTestDatabase());

    const id = await installationId(flags);

    expect(id).toMatch(UUID_V4);
    expect(await installationId(flags)).toBe(id);
  });

  test('저장값이 UUID v4 형식이 아니면 새로 만들어 저장합니다', async () => {
    const flags = createDeviceFlags(openTestDatabase());
    await flags.write(INSTALLATION_ID_KEY, 'broken');

    const id = await installationId(flags);

    expect(id).toMatch(UUID_V4);
    expect(await flags.read(INSTALLATION_ID_KEY)).toBe(id);
  });
});

describe('사주 지문', () => {
  type FingerprintInput = Parameters<typeof sajuFingerprint>[0];

  const birth: FingerprintInput['birth'] = {
    calendar: 'solar',
    date: { year: 1990, month: 5, day: 17 },
    isLeapMonth: false,
    time: { status: 'known', value: '09:30' },
    gender: 'female',
    timezone: 'Asia/Seoul',
    place: { status: 'not_asked' },
  };
  const profile: FingerprintInput = { birth, currentTimezone: 'Asia/Seoul' };

  test('Flutter 앱과 같은 값입니다(golden)', async () => {
    expect(await sajuFingerprint(profile)).toBe(
      '624074eb40d9edbbd010014cf2374c93b66f010dd26ceb5c45fd2f052a6b8ed2',
    );
  });

  test('호칭과 언어는 지문에 들어가지 않습니다', async () => {
    const withHonorific = { ...profile, honorific: '바다', language: 'en' };

    expect(await sajuFingerprint(withHonorific)).toBe(await sajuFingerprint(profile));
  });

  test.each<[string, FingerprintInput]>([
    ['출생 시간', { ...profile, birth: { ...birth, time: { status: 'known', value: '09:31' } } }],
    ['성별', { ...profile, birth: { ...birth, gender: 'male' } }],
    ['출생지', { ...profile, birth: { ...birth, place: { status: 'city', cityId: 'tokyo' } } }],
    ['윤달', { ...profile, birth: { ...birth, isLeapMonth: true } }],
    ['현재 시간대', { ...profile, currentTimezone: 'America/Los_Angeles' }],
  ])('%s가 다르면 지문이 다릅니다', async (_, changed) => {
    expect(await sajuFingerprint(changed)).not.toBe(await sajuFingerprint(profile));
  });

  test('중첩 객체의 키 순서와 상관없이 같은 정규화 결과입니다', () => {
    const value = { b: { y: 1, x: [2, { q: 1, p: 2 }] }, a: 'v' };

    expect(fingerprintCanonicalJson(value)).toBe('{"a":"v","b":{"x":[2,{"p":2,"q":1}],"y":1}}');
  });
});

test('보안 저장소의 값은 이 기기 전용입니다', async () => {
  await deviceSecureStore.write('k', 'v');

  expect(SecureStorage.setItemAsync).toHaveBeenCalledWith('k', 'v', {
    keychainAccessible: SecureStorage.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  });
});
