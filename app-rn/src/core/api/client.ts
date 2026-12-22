import createClient, { type Client, type Middleware } from 'openapi-fetch';

import { apiRoutes } from './gen/routes';
import type { paths } from './gen/schema';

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
export function createApiClient(options: { baseUrl: string; fetch?: typeof fetch }): ApiClient {
  const client = createClient<paths>({
    baseUrl: options.baseUrl,
    ...(options.fetch && { fetch: (request) => (options.fetch ?? fetch)(request) }),
  });
  client.use(contractContentType);
  return client;
}
