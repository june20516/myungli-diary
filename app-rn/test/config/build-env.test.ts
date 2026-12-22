import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { firebaseConfigFile, readBuildEnv } from '../../config/build-env';

const API = 'https://api.example.com';

describe('readBuildEnv', () => {
  test('debug는 값이 없으면 staging과 로컬 server입니다', () => {
    expect(readBuildEnv({})).toEqual({
      isRelease: false,
      firebaseEnv: 'staging',
      apiBaseUrl: 'http://localhost:8080',
    });
  });

  test.each([{ BUILD_MODE: 'release' }, { EAS_BUILD: 'true' }])(
    'release는 값이 꼭 있어야 합니다: %j',
    (release) => {
      expect(() => readBuildEnv({ ...release, API_BASE_URL: API })).toThrow('FIREBASE_ENV');
      expect(() => readBuildEnv({ ...release, FIREBASE_ENV: 'prod' })).toThrow('API_BASE_URL');
      expect(readBuildEnv({ ...release, FIREBASE_ENV: 'prod', API_BASE_URL: API })).toEqual({
        isRelease: true,
        firebaseEnv: 'prod',
        apiBaseUrl: API,
      });
    },
  );

  test('모르는 FIREBASE_ENV는 거절합니다', () => {
    expect(() => readBuildEnv({ FIREBASE_ENV: 'dev' })).toThrow('dev');
  });
});

describe('firebaseConfigFile', () => {
  const localDir = mkdtempSync(join(tmpdir(), 'build-env-'));
  const values = { MYUNGLI_LOCAL_DIR: localDir };

  test('보관 폴더의 환경 폴더에서 찾습니다', () => {
    const file = join(localDir, 'app/prod/google-services.json');
    mkdirSync(join(localDir, 'app/prod'), { recursive: true });
    writeFileSync(file, '{}');

    expect(firebaseConfigFile('prod', 'google-services.json', values)).toBe(file);
  });

  test('파일이 없으면 찾은 경로와 되찾는 문서를 알리며 실패합니다', () => {
    expect(() => firebaseConfigFile('staging', 'google-services.json', values)).toThrow(
      /app\/staging\/google-services\.json.*docs\/local-values\.md/,
    );
  });
});
