import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { copyFirebaseConfig, readBuildEnv } from '../../config/build-env';

const API = 'https://api.example.com';

describe('readBuildEnv', () => {
  test('debug는 값이 없으면 staging과 로컬 server입니다', () => {
    expect(readBuildEnv({})).toEqual({
      isRelease: false,
      firebaseEnv: 'staging',
      apiBaseUrl: 'http://localhost:8080',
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
