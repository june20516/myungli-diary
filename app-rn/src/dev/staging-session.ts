import { nativeApplicationVersion } from 'expo-application';
import { randomUUID } from 'expo-crypto';

import { noAds } from './dev-ads';
import { SILENT_REPORTER } from './dev-environment';
import { type DevSession, type OpenDatabase, openEmptyDatabase } from './dev-session';

import { matchRoute } from '@/core/api/api-route';
import { sendRequest } from '@/core/api/session-fetch';
import { TokenStore } from '@/core/api/token-store';
import { systemClock } from '@/core/clock/clock';
import { deviceTimezone } from '@/core/platform/device-timezone';
import { createMemorySecureStore } from '@/core/storage/memory-secure-store';
import { createStagingAds } from '@/shell/staging-ads/staging-ads';

/**
 * E2E의 staging 모드. 앱은 staging server에 붙고, 로그인과 계정 준비만 Mac의 relay(`tool/e2e/staging/`)를
 * 거칩니다. 비밀은 relay만 들고 있어 앱과 기기에는 없습니다.
 */

/** Android에서는 `adb reverse`로 Mac의 relay에 닿습니다. */
export const RELAY_URL = 'http://127.0.0.1:47283';

const READY_TIMEOUT_MS = 3_000;
/** relay가 staging을 여러 번 부르므로(로그인, 동의, 프로필, 광고 제거 기간) 넉넉합니다. */
const SESSION_TIMEOUT_MS = 90_000;

type SendRequest = (request: Request) => Promise<Response>;

/** 앱을 띄우기 전에 준비할 계정. */
type AccountSetup =
  /** 계정을 만들지 않습니다. 화면에서 로그인하면 새 계정이 생깁니다. */
  | { readonly kind: 'none' }
  /** 프로필이 있는 계정만 만들고, 로그인은 화면에서 합니다. */
  | { readonly kind: 'existing' }
  /** 프로필이 있는 계정으로 로그인한 채 띄웁니다. */
  | { readonly kind: 'signedIn'; readonly adFreeDays: number };

/** staging에서 돌 수 있는 시나리오. 이름은 fake 모드와 같습니다. */
const ACCOUNT_SETUPS: Readonly<Record<string, AccountSetup>> = {
  'new-user': { kind: 'none' },
  overseas: { kind: 'none' },
  'returning-user': { kind: 'existing' },
  member: { kind: 'signedIn', adFreeDays: 0 },
  'reward-unlock': { kind: 'signedIn', adFreeDays: 0 },
  'evidence-unlocked': { kind: 'signedIn', adFreeDays: 1 },
};

export const STAGING_SCENARIOS = Object.keys(ACCOUNT_SETUPS);

/** 테스트 계정 label. relay는 `e2e`로 시작하는 것만 받아, 시험이 만든 계정만 지웁니다. */
export const newRelayLabel = (): string =>
  `e2e${String(Date.now())}${randomUUID().replaceAll('-', '').slice(0, 8)}`;

/** relay로 계정을 준비하고 staging server에 붙습니다. */
export async function startStagingSession(options: {
  scenarioId: string;
  openDatabase: OpenDatabase;
  /** staging server가 로그인 없는 요청에서도 확인하는 토큰(A95). */
  appCheckToken: () => Promise<string | null>;
  send?: SendRequest;
}): Promise<DevSession> {
  const { scenarioId, openDatabase, appCheckToken, send = sendRequest } = options;
  const setup = ACCOUNT_SETUPS[scenarioId];
  if (!setup) throw new Error(`staging 준비가 정해지지 않은 시나리오입니다: ${scenarioId}`);

  await expectRelayReady();
  const label = newRelayLabel();
  const secureStore = createMemorySecureStore();
  const tokens = new TokenStore(secureStore);
  if (setup.kind !== 'none') {
    const adFreeDays = setup.kind === 'signedIn' ? setup.adFreeDays : 0;
    const refreshToken = await createAccount({ label, profile: true, adFreeDays });
    if (setup.kind === 'signedIn') await tokens.seedRefreshToken(refreshToken);
  }

  const database = await openEmptyDatabase(openDatabase);
  return {
    scenarioId,
    // staging의 최소 버전 검사를 실제 앱과 같게 받습니다.
    appVersion: nativeApplicationVersion ?? '',
    appCheckToken,
    send: loginThroughRelay(label, send),
    database,
    secureStore,
    tokens,
    clock: systemClock,
    device: { timezone: deviceTimezone },
    // 실제 광고는 시험이 조종할 수 없어 늘 모의 광고를 보입니다.
    createAds: (api) =>
      createStagingAds({ real: noAds, api, clock: systemClock, reporter: SILENT_REPORTER }),
    close: () => database.closeAsync(),
  };
}

const SOCIAL_LOGINS = ['/v1/auth/kakao', '/v1/auth/line', '/v1/auth/google', '/v1/auth/apple'];

/**
 * 소셜 로그인 요청만 relay의 `/login`으로 돌립니다. 시험 기기에는 제공자 토큰이 없어, relay가 테스트 로그인을 대신
 * 부르고 그 응답을 그대로 돌려줍니다. 제공자 토큰과 앱의 헤더는 relay에 넘기지 않습니다.
 */
export const loginThroughRelay =
  (label: string, send: SendRequest): SendRequest =>
  (request) => {
    const route = matchRoute(request.method, new URL(request.url).pathname);
    const isLogin = route?.method === 'POST' && SOCIAL_LOGINS.includes(route.pathTemplate);
    return send(isLogin ? relayRequest('/login', { label }) : request);
  };

const relayRequest = (path: string, body: object): Request =>
  new Request(`${RELAY_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

/** relay가 떠 있는지 봅니다. 아니면 원인을 붙여 실패합니다. */
export async function expectRelayReady(timeoutMs = READY_TIMEOUT_MS): Promise<void> {
  let cause: string;
  try {
    const { status } = await fetchWithin(timeoutMs, new Request(`${RELAY_URL}/ready`));
    if (status === 200) return;
    cause = `status ${String(status)}`;
  } catch (error) {
    cause = error instanceof Error ? error.message : typeof error;
  }
  throw new Error(`relay 준비 안 됨: tool/e2e/run.sh --staging으로 실행 (${cause})`);
}

/** 계정을 만들고 refresh token을 돌려줍니다. 실패해도 응답 본문은 남기지 않습니다. */
async function createAccount(body: {
  label: string;
  profile: boolean;
  adFreeDays: number;
}): Promise<string> {
  const response = await fetchWithin(SESSION_TIMEOUT_MS, relayRequest('/session', body));
  if (!response.ok) throw new Error(`relay /session 실패: ${String(response.status)}`);
  const { refreshToken } = (await response.json()) as { refreshToken?: unknown };
  if (typeof refreshToken !== 'string') {
    throw new Error('relay /session 응답에 refreshToken이 없습니다');
  }
  return refreshToken;
}

async function fetchWithin(timeoutMs: number, request: Request): Promise<Response> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('timeout'));
    }, timeoutMs);
  });
  try {
    return await Promise.race([fetch(request), timeout]);
  } finally {
    clearTimeout(timer);
  }
}
