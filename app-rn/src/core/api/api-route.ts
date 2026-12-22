import { apiRoutes } from './gen/routes';

/** 계약의 operation 하나. 표는 계약에서 생성합니다(`gen/routes.ts`). */
export interface ApiRoute {
  /** 대문자 HTTP method. */
  readonly method: string;
  /** 경로 템플릿. 예: `/v1/daily/{date}` */
  readonly pathTemplate: string;
  readonly operationId: string;
  /** 로그인 토큰이 필요한지. */
  readonly requiresBearer: boolean;
  /** App Check 토큰(`X-Firebase-AppCheck`)이 필요한지. */
  readonly requiresAppCheck: boolean;
  /** 요청 본문이 `application/json`이 아닐 때의 형식. */
  readonly contentType?: string;
}

/** 경로가 템플릿과 맞으면 경로 매개변수를, 아니면 undefined를 돌려줍니다. */
export function pathParametersOf(
  route: ApiRoute,
  path: string,
): Record<string, string> | undefined {
  const template = route.pathTemplate.split('/');
  const segments = segmentsOf(path);
  if (template.length !== segments.length) return undefined;

  const parameters: Record<string, string> = {};
  for (const [index, expected] of template.entries()) {
    const actual = segments[index] ?? '';
    if (!isParameter(expected)) {
      if (expected !== actual) return undefined;
    } else if (actual === '') {
      return undefined;
    } else {
      parameters[expected.slice(1, -1)] = actual;
    }
  }
  return parameters;
}

/**
 * 요청에 맞는 operation을 찾습니다. query와 끝 슬래시는 무시합니다.
 * 글자 그대로 쓰는 경로가 매개변수 경로보다 우선합니다.
 */
export function matchRoute(method: string, path: string): ApiRoute | undefined {
  return apiRoutes
    .filter((route) => route.method === method.toUpperCase() && pathParametersOf(route, path))
    .sort((a, b) => parameterCount(a) - parameterCount(b))[0];
}

const parameterCount = (route: ApiRoute) =>
  route.pathTemplate.split('/').filter(isParameter).length;

const isParameter = (segment: string) => segment.startsWith('{') && segment.endsWith('}');

function segmentsOf(path: string): string[] {
  const [withoutQuery = ''] = path.split('?');
  return withoutQuery.replace(/(?<=.)\/$/, '').split('/');
}
