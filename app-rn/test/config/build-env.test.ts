import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { copyFirebaseConfig, readBuildEnv as readBuildEnvOf } from '../../config/build-env';

const API = 'https://api.example.com';

/** 이 Mac의 실제 보관 폴더를 읽지 않습니다. */
const NO_LOCAL_DIR = { MYUNGLI_LOCAL_DIR: '/no-such-dir' };
const readBuildEnv = (values: Record<string, string>) =>
  readBuildEnvOf({ ...NO_LOCAL_DIR, ...values });

/** Android의 Apple 웹 로그인이 거치는 주소. server를 따로 정해도 Apple에 등록한 환경의 값입니다. */
const appleReturnOf = (host: string) => ({
  appLinkHost: host,
  adFreeProductIds: 'ad_free_1m',
  appleRedirectUri: `https://${host}/v1/auth/apple/callback`,
});

describe('readBuildEnv', () => {
  test('debug는 값이 없으면 staging과 로컬 server입니다', () => {
    expect(readBuildEnv({})).toEqual({
      isRelease: false,
      firebaseEnv: 'staging',
      apiBaseUrl: 'http://localhost:8080',
      ...appleReturnOf('api-staging.myungli-diary.app'),
    });
  });

  test.each([
    ['staging', 'https://api-staging.myungli-diary.app'],
    ['prod', 'https://api.myungli-diary.app'],
  ])('FIREBASE_ENV=%s를 주면 server도 그 환경입니다', (firebaseEnv, apiBaseUrl) => {
    expect(readBuildEnv({ FIREBASE_ENV: firebaseEnv })).toEqual({
      isRelease: false,
      firebaseEnv,
      apiBaseUrl,
      ...appleReturnOf(new URL(apiBaseUrl).host),
    });
  });

  test('API_BASE_URL을 주면 server 주소만 바뀝니다', () => {
    const env = readBuildEnv({ FIREBASE_ENV: 'prod', API_BASE_URL: API });

    expect(env).toMatchObject({ firebaseEnv: 'prod', apiBaseUrl: API });
  });

  test.each([{ BUILD_MODE: 'release' }, { EAS_BUILD: 'true' }])(
    'release는 환경을 꼭 정해야 합니다: %j',
    (release) => {
      expect(() => readBuildEnv({ ...release, API_BASE_URL: API })).toThrow('FIREBASE_ENV');
      expect(readBuildEnv({ ...release, FIREBASE_ENV: 'prod' })).toMatchObject({ isRelease: true });
    },
  );

  test('App Check debug 토큰은 debug를 밝혔고 staging일 때만 있습니다', () => {
    const localDir = mkdtempSync(join(tmpdir(), 'debug-token-'));
    mkdirSync(join(localDir, 'app/staging'), { recursive: true });
    writeFileSync(
      join(localDir, 'app/staging/dart-defines.json'),
      JSON.stringify({ APP_CHECK_DEBUG_TOKEN: 'fake-token' }),
    );
    const tokenOf = (values: Record<string, string>) =>
      readBuildEnv({ MYUNGLI_LOCAL_DIR: localDir, ...values }).appCheckDebugToken;

    expect(tokenOf({ BUILD_MODE: 'debug' })).toBe('fake-token');
    expect(tokenOf({ FIREBASE_ENV: 'staging' })).toBeUndefined();
    expect(tokenOf({ BUILD_MODE: 'debug', FIREBASE_ENV: 'prod' })).toBeUndefined();
    expect(
      tokenOf({ BUILD_MODE: 'debug', EAS_BUILD: 'true', FIREBASE_ENV: 'staging' }),
    ).toBeUndefined();
    expect(tokenOf({ BUILD_MODE: 'release', FIREBASE_ENV: 'staging' })).toBeUndefined();
  });

  test('모르는 FIREBASE_ENV는 거절합니다', () => {
    expect(() => readBuildEnv({ FIREBASE_ENV: 'dev' })).toThrow('dev');
  });
});

describe('copyFirebaseConfig', () => {
  const localDir = mkdtempSync(join(tmpdir(), 'build-env-'));
  const projectRoot = mkdtempSync(join(tmpdir(), 'project-'));
  const copy = (env: 'staging' | 'prod') =>
    copyFirebaseConfig(env, 'google-services.json', { MYUNGLI_LOCAL_DIR: localDir }, projectRoot);

  test('환경 폴더의 파일을 복사하고 상대 경로를 돌려줍니다', () => {
    mkdirSync(join(localDir, 'app/prod'), { recursive: true });
    writeFileSync(join(localDir, 'app/prod/google-services.json'), 'prod 설정');

    const path = copy('prod');

    expect(path).toBe('./.local/firebase/prod/google-services.json');
    expect(readFileSync(join(projectRoot, path), 'utf8')).toBe('prod 설정');
  });

  test('파일이 없으면 찾은 경로와 되찾는 문서를 알리며 실패합니다', () => {
    expect(() => copy('staging')).toThrow(
      /app\/staging\/google-services\.json.*docs\/local-values\.md/,
    );
  });
});

describe('시나리오로 도는 개발용 앱', () => {
  const devSessionOf = (values: Record<string, string>) => readBuildEnv(values).devSession;

  test('API_MODE로 켜고 SCENARIO로 고릅니다', () => {
    expect(devSessionOf({})).toBeUndefined();
    expect(devSessionOf({ API_MODE: 'http', SCENARIO: 'member' })).toBeUndefined();
    expect(devSessionOf({ API_MODE: 'fake' })).toEqual({ kind: 'fake', scenario: 'new-user' });
    expect(devSessionOf({ API_MODE: 'fake', SCENARIO: 'none' })?.scenario).toBe('');
    expect(
      devSessionOf({ API_MODE: 'staging-e2e', FIREBASE_ENV: 'staging', SCENARIO: 'member' }),
    ).toEqual({ kind: 'staging', scenario: 'member' });
  });

  test('staging 시험은 staging server에만 붙습니다', () => {
    expect(() => devSessionOf({ API_MODE: 'staging-e2e' })).toThrow('FIREBASE_ENV=staging');
    expect(() => devSessionOf({ API_MODE: 'staging-e2e', FIREBASE_ENV: 'prod' })).toThrow(
      'FIREBASE_ENV=staging',
    );
  });

  test('모르는 값과 release 빌드는 거절합니다', () => {
    expect(() => devSessionOf({ API_MODE: 'mock' })).toThrow('mock');
    for (const API_MODE of ['fake', 'staging-e2e']) {
      expect(() =>
        devSessionOf({ API_MODE, BUILD_MODE: 'release', FIREBASE_ENV: 'staging' }),
      ).toThrow('release');
    }
  });
});
