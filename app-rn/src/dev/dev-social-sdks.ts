import type { SocialSdks } from '@/features/auth/model/social-sdks';

/** 계약 모양(43자)의 교환 코드. */
export const DEV_EXCHANGE_CODE = 'fakeAppleExchangeCode0000000000000000000000';

/** Apple 웹 로그인이 앱으로 돌아온 주소. */
export const appleReturnUrl = (query: Readonly<Record<string, string>>): string =>
  `https://localhost/auth/apple?${new URLSearchParams(query).toString()}`;

/** 창을 띄우지 않고 바로 로그인되는 제공자. server도 대역이거나 relay라 증명을 확인하지 않습니다. */
export const createDevSocialSdks = (): SocialSdks => ({
  kakao: () => Promise.resolve('fake-kakao-id-token'),
  line: () => Promise.resolve('fake-line-id-token'),
  google: () => Promise.resolve('fake-google-id-token'),
  appleNative: () =>
    Promise.resolve({
      idToken: 'fake-apple-id-token',
      authorizationCode: 'fake-apple-authorization-code',
    }),
  openAppleWeb: ({ state = '' }) =>
    Promise.resolve(appleReturnUrl({ state, exchange: DEV_EXCHANGE_CODE })),
});
