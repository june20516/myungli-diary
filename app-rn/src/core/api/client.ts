import createClient, { type Client, type Middleware } from 'openapi-fetch';

import type { AppLanguage } from '../l10n/messages';

import { appErrorFrom, UnexpectedError } from './app-error';
import { apiRoutes } from './gen/routes';
import type { paths } from './gen/schema';
import { createSessionFetch, sendRequest } from './session-fetch';
import type { TokenStore } from './token-store';

export type ApiClient = Client<paths>;

/** openapi-fetch는 본문을 늘 `application/json`으로 보냅니다. 계약이 다른 형식을 정한 요청만 고칩니다. */
const contractContentType: Middleware = {
  onRequest({ request, schemaPath }) {
    const route = apiRoutes.find(
      (candidate) => candidate.method === request.method && candidate.pathTemplate === schemaPath,
    );
    if (route?.contentType !== undefined) request.headers.set('Content-Type', route.contentType);
    return request;
  },
};

/** 계약 타입이 붙은 REST 클라이언트. 인증과 오류 처리는 쓰는 쪽이 middleware로 더합니다. */
export function createApiClient(options: {
  baseUrl: string;
  fetch?: (request: Request) => Promise<Response>;
}): ApiClient {
  const client = createClient<paths>({
    baseUrl: options.baseUrl,
    ...(options.fetch && { fetch: options.fetch }),
  });
  client.use(contractContentType);
  return client;
}

export interface AppApi {
  readonly api: ApiClient;
  /** 실패해도 로컬 세션을 건드리지 않는 client(`SessionFetch.fetchWithoutRecovery`). */
  readonly apiWithoutRecovery: ApiClient;
  /** 로그인한 계정과 상관없이 보내는 client. 다른 세션의 토큰을 직접 붙이는 요청이 씁니다. */
  readonly apiWithoutSession: ApiClient;
}

/** 앱이 쓰는 REST 클라이언트. 실패는 모두 `AppError`로 던집니다. */
export function createAppApi(options: {
  baseUrl: string;
  tokens: TokenStore;
  appCheckToken: () => Promise<string | null>;
  language: () => AppLanguage;
  /** 실제 전송. fake 모드는 대역 서버를 넘깁니다. */
  send?: (request: Request) => Promise<Response>;
}): AppApi {
  const { baseUrl, send = sendRequest } = options;
  const apiWithoutSession = createApiClient({ baseUrl, fetch: failOnError(send) });
  const session = createSessionFetch({
    ...options,
    send,
    refresh: (refreshToken) =>
      dataOf(apiWithoutSession.POST('/v1/auth/refresh', { body: { refreshToken } })),
  });
  return {
    api: createApiClient({ baseUrl, fetch: session.fetch }),
    apiWithoutRecovery: createApiClient({ baseUrl, fetch: session.fetchWithoutRecovery }),
    apiWithoutSession,
  };
}

const failOnError =
  (send: (request: Request) => Promise<Response>) =>
  async (request: Request): Promise<Response> => {
    const response = await send(request);
    if (!response.ok) throw await appErrorFrom(response);
    return response;
  };

/** 본문이 있어야 하는 응답의 본문. 비었으면 `UnexpectedError`입니다. */
export async function dataOf<Data>(response: Promise<{ data?: Data }>): Promise<Data> {
  const { data } = await response;
  if (data === undefined) throw new UnexpectedError(new Error('빈 응답'));
  return data;
}
