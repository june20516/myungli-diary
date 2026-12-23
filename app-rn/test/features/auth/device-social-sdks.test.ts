import { initializeKakaoSDK } from '@react-native-kakao/core';
import { type KakaoLoginToken, login, logout } from '@react-native-kakao/user';
import { type AppleAuthenticationCredential, signInAsync } from 'expo-apple-authentication';

import auth from '../../../config/auth.json';

import { createDeviceSocialSdks } from '@/features/auth/data/device-social-sdks';
import { SocialSignInCancelled } from '@/features/auth/model/social-sdks';

jest.mock('@react-native-kakao/core', () => ({ initializeKakaoSDK: jest.fn() }));
jest.mock('@react-native-kakao/user', () => ({ login: jest.fn(), logout: jest.fn() }));
jest.mock('expo-apple-authentication', () => ({ signInAsync: jest.fn() }));

const mockLine = { signIn: jest.fn(), signOut: jest.fn() };
const mockGoogle = { signIn: jest.fn(), signOut: jest.fn() };
const mockAuthTab = { open: jest.fn() };
jest.mock('../../../modules/line-login', () => ({ deviceLineLogin: () => mockLine }));
jest.mock('../../../modules/google-id', () => ({ deviceGoogleId: () => mockGoogle }));
jest.mock('../../../modules/auth-tab', () => ({ deviceAuthTab: () => mockAuthTab }));

const sdks = createDeviceSocialSdks({
  appLinkHost: 'link.example.com',
  appleRedirectUri: 'https://api.example.com/v1/auth/apple/callback',
});
const failure = (code: string) => Object.assign(new Error('sdk'), { code });

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(initializeKakaoSDK).mockResolvedValue(undefined);
  jest.mocked(login).mockResolvedValue({ idToken: 'kakao' } as KakaoLoginToken);
  jest.mocked(logout).mockResolvedValue(undefined);
  for (const [sdk, token] of [
    [mockLine, 'line'],
    [mockGoogle, 'google'],
  ] as const) {
    sdk.signIn.mockResolvedValue(token);
    sdk.signOut.mockResolvedValue(undefined);
  }
});

test('식별자와 해시 nonce를 넘깁니다', async () => {
  await expect(sdks.kakao('hash')).resolves.toBe('kakao');
  expect(initializeKakaoSDK).toHaveBeenCalledWith(auth.KAKAO_NATIVE_APP_KEY);
  expect(login).toHaveBeenCalledWith({ nonce: 'hash' });

  await expect(sdks.line('hash')).resolves.toBe('line');
  expect(mockLine.signIn).toHaveBeenCalledWith({ channelId: auth.LINE_CHANNEL_ID, nonce: 'hash' });

  await expect(sdks.google('hash')).resolves.toBe('google');
  expect(mockGoogle.signIn).toHaveBeenCalledWith({
    serverClientId: auth.GOOGLE_SERVER_CLIENT_ID,
    iosClientId: auth.GOOGLE_IOS_CLIENT_ID,
    nonce: 'hash',
  });
});

test('Apple은 이름과 이메일을 요청하지 않습니다(D82 ④)', async () => {
  jest.mocked(signInAsync).mockResolvedValue({
    identityToken: 'apple',
    authorizationCode: 'code',
  } as AppleAuthenticationCredential);
  await expect(sdks.appleNative('hash')).resolves.toEqual({
    idToken: 'apple',
    authorizationCode: 'code',
  });
  expect(signInAsync).toHaveBeenCalledWith({ nonce: 'hash' });
});

test('로그인한 뒤 SDK에 남은 로그인을 지우고, 지우지 못해도 성공입니다(A82)', async () => {
  jest.mocked(logout).mockRejectedValue(new Error('sdk'));
  mockLine.signOut.mockRejectedValue(new Error('sdk'));
  mockGoogle.signOut.mockRejectedValue(new Error('sdk'));
  await expect(sdks.kakao('hash')).resolves.toBe('kakao');
  await expect(sdks.line('hash')).resolves.toBe('line');
  await expect(sdks.google('hash')).resolves.toBe('google');
  expect(logout).toHaveBeenCalledTimes(1);
  expect(mockLine.signOut).toHaveBeenCalledTimes(1);
  expect(mockGoogle.signOut).toHaveBeenCalledTimes(1);
});

test('SDK마다 다른 취소를 하나로 모으고, 그 밖의 오류는 그대로 던집니다', async () => {
  const providers = [
    [jest.mocked(login), 'Cancelled', () => sdks.kakao('hash')],
    [mockLine.signIn, 'ERR_CANCELED', () => sdks.line('hash')],
    [mockGoogle.signIn, 'ERR_CANCELED', () => sdks.google('hash')],
    [jest.mocked(signInAsync), 'ERR_REQUEST_CANCELED', () => sdks.appleNative('hash')],
  ] as const;
  for (const [sdk, code, signIn] of providers) {
    sdk.mockRejectedValue(failure(code));
    await expect(signIn()).rejects.toBeInstanceOf(SocialSignInCancelled);
    const other = failure('NETWORK');
    sdk.mockRejectedValue(other);
    await expect(signIn()).rejects.toBe(other);
  }
});

test('Apple 웹 로그인은 받는 정보 없이 열고, 앱의 App Link로 돌아옵니다', async () => {
  mockAuthTab.open.mockResolvedValue('https://link.example.com/auth/apple?state=s');
  await expect(sdks.openAppleWeb({ nonce: 'hash', state: 's' })).resolves.toContain('state=s');
  const [url, host, path] = mockAuthTab.open.mock.lastCall as [string, string, string];
  expect([host, path]).toEqual(['link.example.com', '/auth/apple']);
  const { origin, pathname, searchParams } = new URL(url);
  expect(origin + pathname).toBe('https://appleid.apple.com/auth/authorize');
  expect(Object.fromEntries(searchParams)).toEqual({
    client_id: auth.APPLE_SERVICES_ID,
    redirect_uri: 'https://api.example.com/v1/auth/apple/callback',
    response_mode: 'form_post',
    response_type: 'code id_token',
    nonce: 'hash',
    state: 's',
  });
});

test('Apple 웹 로그인의 탭을 닫으면 userCancelled입니다', async () => {
  mockAuthTab.open.mockRejectedValue(failure('ERR_CANCELED'));
  await expect(sdks.openAppleWeb({})).rejects.toMatchObject({ reason: 'userCancelled' });
  const other = failure('ERR_NO_BROWSER');
  mockAuthTab.open.mockRejectedValue(other);
  await expect(sdks.openAppleWeb({})).rejects.toBe(other);
});
