import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/** 앱이 붙는 Firebase 프로젝트(app 결정 A93, D99). */
export type FirebaseEnv = 'staging' | 'prod';

export interface BuildEnv {
  /** 스토어나 테스트 트랙에 낼 빌드인지. debug 기본값을 쓰지 않습니다. */
  readonly isRelease: boolean;
  readonly firebaseEnv: FirebaseEnv;
  readonly apiBaseUrl: string;
}

type EnvironmentValues = Readonly<Record<string, string | undefined>>;

const LOCAL_SERVER = 'http://localhost:8080';

/**
 * 빌드 환경 값을 읽습니다. 규칙은 Flutter 앱과 같습니다.
 * debug는 값이 없으면 staging과 로컬 server이고, release(`BUILD_MODE=release`나 EAS 빌드)는 값이 꼭 있어야 합니다.
 */
export function readBuildEnv(values: EnvironmentValues): BuildEnv {
  const isRelease = values.BUILD_MODE === 'release' || values.EAS_BUILD === 'true';
  return {
    isRelease,
    firebaseEnv: readFirebaseEnv(values.FIREBASE_ENV, isRelease),
    apiBaseUrl: readApiBaseUrl(values.API_BASE_URL, isRelease),
  };
}

function readFirebaseEnv(value: string | undefined, isRelease: boolean): FirebaseEnv {
  if (!value) {
    if (isRelease) throw new Error('release 빌드에는 FIREBASE_ENV(staging, prod)가 필요합니다.');
    return 'staging';
  }
  if (value !== 'staging' && value !== 'prod') {
    throw new Error(`FIREBASE_ENV는 staging, prod 중 하나여야 합니다: ${value}`);
  }
  return value;
}

function readApiBaseUrl(value: string | undefined, isRelease: boolean): string {
  if (value) return value;
  if (isRelease) throw new Error('release 빌드에는 API_BASE_URL이 필요합니다.');
  return LOCAL_SERVER;
}

/** prebuild에 넘길 사본을 두는 곳. 커밋하지 않는 산출물입니다. */
const COPY_DIR = '.local/firebase';

/**
 * 저장소 밖 보관 폴더(D98, 대장 K5)의 Firebase 설정 파일을 복사하고, 사본의 상대 경로를 돌려줍니다.
 * 앱 설정은 앱 안에 그대로 실리므로 절대 경로를 쓰면 빌드한 사람의 폴더 이름이 배포됩니다.
 */
export function copyFirebaseConfig(
  env: FirebaseEnv,
  name: 'google-services.json' | 'GoogleService-Info.plist',
  values: EnvironmentValues,
  projectRoot: string,
): string {
  const localDir = values.MYUNGLI_LOCAL_DIR || join(homedir(), '.config', 'myungli');
  const original = join(localDir, 'app', env, name);
  if (!existsSync(original)) {
    throw new Error(
      `Firebase 설정 파일이 없습니다: ${original} (docs/local-values.md K5, 되찾는 법은 §6)`,
    );
  }
  mkdirSync(join(projectRoot, COPY_DIR, env), { recursive: true });
  copyFileSync(original, join(projectRoot, COPY_DIR, env, name));
  return `./${COPY_DIR}/${env}/${name}`;
}
