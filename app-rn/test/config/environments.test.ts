import auth from '../../config/auth.json';
import { environments } from '../../config/environments';

test('로그인 제공자 식별자 다섯이 모두 있습니다', () => {
  expect(Object.keys(auth).sort()).toEqual([
    'APPLE_SERVICES_ID',
    'GOOGLE_IOS_CLIENT_ID',
    'GOOGLE_SERVER_CLIENT_ID',
    'KAKAO_NATIVE_APP_KEY',
    'LINE_CHANNEL_ID',
  ]);
  expect(Object.values(auth).filter((value) => value.trim() === '')).toEqual([]);
});

test.each([
  ['staging', 'api-staging.myungli-diary.app', 'true'],
  ['prod', 'api.myungli-diary.app', 'false'],
] as const)('%s의 API, App Link, Apple 복귀 주소는 %s입니다', (name, host, stagingAds) => {
  expect(environments[name]).toEqual({
    API_BASE_URL: `https://${host}`,
    FIREBASE_ENV: name,
    APP_LINK_HOST: host,
    APPLE_REDIRECT_URI: `https://${host}/v1/auth/apple/callback`,
    // staging만 모의 광고와 staging 보상 경로를 켭니다(D101).
    STAGING_ADS: stagingAds,
    // 두 스토어, 두 환경이 같습니다(E12).
    AD_FREE_PRODUCT_IDS: 'ad_free_1m',
  });
});
