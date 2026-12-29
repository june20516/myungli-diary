import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

import type { DevSessionOptions } from './app-extra';
import { type EnvironmentName, environments } from './environments';

export interface BuildEnv {
  /** 스토어나 테스트 트랙에 낼 빌드인지. debug 기본값을 쓰지 않습니다. */
  readonly isRelease: boolean;
  readonly firebaseEnv: EnvironmentName;
  readonly apiBaseUrl: string;
  readonly appLinkHost: string;
  readonly adFreeProductIds: string;
  readonly appleRedirectUri: string;
  /** 콘솔에 등록한 App Check debug 토큰(K4). 개발 서버(`npm start`)가 staging으로 뜰 때만 있습니다. */
  readonly appCheckDebugToken?: string;
  /** 시나리오로 도는 개발용 앱의 설정. `API_MODE`가 `fake`나 `staging-e2e`일 때만 있습니다. */
  readonly devSession?: DevSessionOptions;
}

type EnvironmentValues = Readonly<Record<string, string | undefined>>;

const LOCAL_SERVER = 'http://localhost:8080';
const DEFAULT_SCENARIO = 'new-user';

/**
 * 빌드 환경 값을 읽습니다.
 * `FIREBASE_ENV`를 주면 server 주소도 그 환경의 파일(`config/env/`)에서 읽어, 둘이 어긋나지 않습니다.
 * 주지 않으면 staging Firebase와 로컬 server이고, release(`BUILD_MODE=release`나 EAS 빌드)는 꼭 주어야 합니다.
 * `API_BASE_URL`은 server 주소만 바꿔 볼 때 씁니다.
 *
 * App Check debug 토큰은 `BUILD_MODE=debug`를 밝혔을 때만 넣습니다. 네이티브 빌드는 Release 구성이어도 이 값을
 * 알려 주지 않으므로, 빠뜨리면 토큰이 빠지는 쪽이어야 합니다.
 */
export function readBuildEnv(values: EnvironmentValues): BuildEnv {
  const isRelease = values.BUILD_MODE === 'release' || values.EAS_BUILD === 'true';
  const chosen = readFirebaseEnv(values.FIREBASE_ENV);
  if (isRelease && !chosen) {
    throw new Error('release 빌드에는 FIREBASE_ENV(staging, prod)가 필요합니다.');
  }
  const firebaseEnv = chosen ?? 'staging';
  const appCheckDebugToken =
    values.BUILD_MODE === 'debug' && !isRelease && firebaseEnv === 'staging'
      ? readAppCheckDebugToken(values)
      : undefined;
  const devSession = readDevSession(values);
  if (isRelease && devSession) {
    throw new Error('release 빌드에서는 API_MODE로 fake나 staging-e2e를 쓸 수 없습니다.');
  }
  // 시험 계정을 만들므로 다른 환경에는 붙지 않게 합니다.
  if (devSession?.kind === 'staging' && chosen !== 'staging') {
    throw new Error('API_MODE=staging-e2e에는 FIREBASE_ENV=staging이 필요합니다.');
  }
  return {
    isRelease,
    firebaseEnv,
    apiBaseUrl: values.API_BASE_URL || (chosen ? environments[chosen].API_BASE_URL : LOCAL_SERVER),
    appLinkHost: environments[firebaseEnv].APP_LINK_HOST,
    adFreeProductIds: environments[firebaseEnv].AD_FREE_PRODUCT_IDS,
    appleRedirectUri: environments[firebaseEnv].APPLE_REDIRECT_URI,
    ...(appCheckDebugToken && { appCheckDebugToken }),
    ...(devSession && { devSession }),
  };
}

/** `API_MODE`는 `http`(기본), `fake`, `staging-e2e`이고, 시나리오는 `SCENARIO`로 고릅니다(`none`은 고를 때까지 기다림). */
function readDevSession(values: EnvironmentValues): DevSessionOptions | undefined {
  const chosen = values.SCENARIO || DEFAULT_SCENARIO;
  const scenario = chosen === 'none' ? '' : chosen;
  switch (values.API_MODE || 'http') {
    case 'http':
      return undefined;
    case 'fake':
      return { kind: 'fake', scenario };
    case 'staging-e2e':
      return { kind: 'staging', scenario };
    default:
      throw new Error(
        `API_MODE는 http, fake, staging-e2e 중 하나여야 합니다: ${values.API_MODE ?? ''}`,
      );
  }
}

function readAppCheckDebugToken(values: EnvironmentValues): string | undefined {
  const file = join(localDirOf(values), 'app', 'staging', 'dart-defines.json');
  if (!existsSync(file)) return undefined;
  const { APP_CHECK_DEBUG_TOKEN: token } = JSON.parse(readFileSync(file, 'utf8')) as {
    APP_CHECK_DEBUG_TOKEN?: string;
  };
  return token;
}

/** 저장소 밖 보관 폴더(D98). */
const localDirOf = (values: EnvironmentValues): string =>
  values.MYUNGLI_LOCAL_DIR || join(homedir(), '.config', 'myungli');

function readFirebaseEnv(value: string | undefined): EnvironmentName | undefined {
  if (!value) return undefined;
  if (value !== 'staging' && value !== 'prod') {
    throw new Error(`FIREBASE_ENV는 staging, prod 중 하나여야 합니다: ${value}`);
  }
  return value;
}

/** prebuild에 넘길 사본을 두는 곳. 커밋하지 않는 산출물입니다. */
const COPY_DIR = '.local/firebase';

/**
 * 저장소 밖 보관 폴더(D98, 대장 K5)의 Firebase 설정 파일을 복사하고, 사본의 상대 경로를 돌려줍니다.
 * 앱 설정은 앱 안에 그대로 실리므로 절대 경로를 쓰면 빌드한 사람의 폴더 이름이 배포됩니다.
 */
export function copyFirebaseConfig(
  env: EnvironmentName,
  name: 'google-services.json' | 'GoogleService-Info.plist',
  values: EnvironmentValues,
  projectRoot: string,
): string {
  const original = join(localDirOf(values), 'app', env, name);
  if (!existsSync(original)) {
    throw new Error(
      `Firebase 설정 파일이 없습니다: ${original} (docs/local-values.md K5, 되찾는 법은 §6)`,
    );
  }
  mkdirSync(join(projectRoot, COPY_DIR, env), { recursive: true });
  copyFileSync(original, join(projectRoot, COPY_DIR, env, name));
  return `./${COPY_DIR}/${env}/${name}`;
}
