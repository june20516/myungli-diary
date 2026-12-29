import type { AppLanguage } from '../l10n/messages';

import { matchRoute } from './api-route';
import {
  AppError,
  appErrorFrom,
  mediaTypeOf,
  OfflineError,
  ProblemError,
  TimeoutError,
  UnexpectedError,
} from './app-error';
import type { components } from './gen/schema';
import type { TokenStore } from './token-store';

type TokenPair = components['schemas']['TokenPair'];
type SendRequest = (request: Request) => Promise<Response>;

/** 응답 본문을 다 받기까지 기다리는 시간. RN의 fetch는 연결, 보내기, 받기의 시간을 따로 정할 수 없습니다. */
export const REQUEST_TIMEOUT_MS = 20_000;

/**
 * 요청을 보내고 본문까지 다 받습니다. 받지 못하면 `OfflineError`나 `TimeoutError`를 던집니다.
 *
 * fetch는 헤더만 받아도 끝나므로, 본문이 멈추거나 끊긴 것까지 여기서 가려냅니다.
 */
export async function sendRequest(request: Request): Promise<Response> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new TimeoutError());
      controller.abort();
    }, REQUEST_TIMEOUT_MS);
  });
  try {
    return await Promise.race([receiveAll(request, controller.signal), timeout]);
  } catch (error) {
    throw error instanceof AppError ? error : new OfflineError();
  } finally {
    clearTimeout(timer);
  }
}

async function receiveAll(request: Request, signal: AbortSignal): Promise<Response> {
  const response = await fetch(request, { signal });
  const body = await response.text();
  if (response.ok && body && !isJson(body)) {
    // iOS는 본문이 도중에 끊겨도 오류 없이 앞부분만 줍니다.
    throw mediaTypeOf(response) === 'application/json'
      ? new OfflineError()
      : new UnexpectedError(new Error('JSON이 아닌 응답'), response.status);
  }
  // 204와 304는 빈 글자도 본문으로 받지 않습니다.
  return new Response(body || null, { status: response.status, headers: response.headers });
}

function isJson(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

export interface SessionOptions {
  readonly tokens: TokenStore;
  /** App Check 토큰. 받지 못하면 null입니다. */
  readonly appCheckToken: () => Promise<string | null>;
  /** 지금 앱의 언어. */
  readonly language: () => AppLanguage;
  /** refresh token을 새 토큰으로 바꿉니다. 이 층을 거치지 않는 client로 보냅니다. */
  readonly refresh: (refreshToken: string) => Promise<TokenPair>;
  readonly send: SendRequest;
}

export interface SessionFetch {
  /** 만료된 access token을 갱신하고 원 요청을 한 번 다시 보냅니다. */
  readonly fetch: SendRequest;
  /**
   * 토큰은 붙이지만 갱신, 재시도, 로그아웃은 하지 않습니다. 새 로그인이 이전 세션의 token을 폐기하는
   * 요청처럼, 실패해도 로컬 세션을 건드리면 안 되는 요청에 씁니다.
   */
  readonly fetchWithoutRecovery: SendRequest;
}

/**
 * 공통 헤더와 인증을 맡는 fetch를 만듭니다. 실패한 응답은 `AppError`로 던집니다.
 *
 * refresh는 진행 중인 것을 함께 기다려 동시에 한 번만 보냅니다. refresh가 거부되면(401, 재사용) 로그아웃하고,
 * 연결 오류나 5xx면 토큰을 남긴 채 그 오류로 끝냅니다.
 */
export function createSessionFetch(options: SessionOptions): SessionFetch {
  const { tokens } = options;
  let refreshing: Promise<void> | null = null;

  const refreshOnce = (): Promise<void> => {
    refreshing ??= refresh(options).finally(() => {
      refreshing = null;
    });
    return refreshing;
  };

  /** 앱을 다시 실행한 직후에는 refresh token만 있습니다. 그것도 없으면 보내지 않고 던집니다. */
  async function restoreSession(request: Request): Promise<void> {
    if (hasAccessToken(tokens) || !requiresBearer(request)) return;
    const refreshToken = await tokens.refreshToken();
    // 읽는 사이 다른 요청의 refresh가 끝났을 수 있습니다.
    if (hasAccessToken(tokens)) return;
    if (refreshToken === null) throw noSession();
    await refreshOnce();
  }

  return {
    async fetch(request) {
      await restoreSession(request);
      const usedToken = tokens.accessToken;
      try {
        return await sendWithHeaders(request, options);
      } catch (error) {
        // 로그아웃된 뒤 늦게 온 401은 다시 보내지 않습니다.
        if (!isTokenExpired(error) || tokens.accessToken === null) throw error;
        // 다른 요청의 refresh가 이미 끝났다면 새 토큰으로 다시 보내기만 합니다.
        if (tokens.accessToken === usedToken) await refreshOnce();
        return sendWithHeaders(request, options);
      }
    },
    fetchWithoutRecovery: (request) => sendWithHeaders(request, options),
  };
}

async function refresh({ tokens, refresh: requestTokens }: SessionOptions): Promise<void> {
  const refreshToken = await tokens.refreshToken();
  if (refreshToken === null) {
    await tokens.signOut();
    throw noSession();
  }
  try {
    await tokens.save(await requestTokens(refreshToken));
  } catch (error) {
    if (isRefreshRejected(error)) await tokens.signOut();
    throw error;
  }
}

async function sendWithHeaders(original: Request, options: SessionOptions): Promise<Response> {
  const { tokens } = options;
  // 다시 보낼 수 있게 원본의 본문은 쓰지 않습니다.
  const request = original.clone();
  // 적지 않으면 iOS가 기기 언어를 붙입니다. 로그인한 요청의 문장 언어는 server가 프로필에서 압니다.
  request.headers.set('Accept-Language', options.language());
  if (tokens.accessToken !== null) {
    request.headers.set('Authorization', `Bearer ${tokens.accessToken}`);
  }
  if (routeOf(request)?.requiresAppCheck) {
    // 토큰을 받지 못하면 헤더 없이 보내고, 막을지는 server가 정합니다(#657).
    const token = await options.appCheckToken();
    if (token !== null) request.headers.set('X-Firebase-AppCheck', token);
  }

  const response = await options.send(request);
  if (isUsable(response)) return response;
  const error = await appErrorFrom(response);
  if (isConsentRequired(error)) tokens.notifyConsentRequired();
  throw error;
}

/** server까지 가지 않고 끝나는, 로그인하지 않은 요청의 오류. */
const noSession = () =>
  new ProblemError({ code: 'auth.refresh_missing', status: 401, fieldErrors: [], traceId: '' });

const hasAccessToken = (tokens: TokenStore) => tokens.accessToken !== null;

/** 304는 오류가 아니라 "가진 캐시를 쓰라"는 답입니다. */
const isUsable = (response: Response) => response.ok || response.status === 304;

const routeOf = (request: Request) => matchRoute(request.method, new URL(request.url).pathname);

/** 계약에 없는 경로는 로그인이 필요하다고 봅니다. */
const requiresBearer = (request: Request) => routeOf(request)?.requiresBearer ?? true;

const isTokenExpired = (error: unknown) =>
  error instanceof ProblemError && error.status === 401 && error.code === 'auth.token_expired';

const isConsentRequired = (error: AppError) =>
  error instanceof ProblemError && error.status === 403 && error.code === 'consent.required';

const isRefreshRejected = (error: unknown) =>
  (error instanceof ProblemError &&
    (error.status === 401 || error.code === 'auth.refresh_reused')) ||
  (error instanceof UnexpectedError && error.status === 401);
