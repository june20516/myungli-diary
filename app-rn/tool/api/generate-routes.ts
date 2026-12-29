import { GENERATED_HEADER } from './generated-header';
import { HTTP_METHODS, type OpenApiSpec, type Operation } from './openapi-spec';

const JSON_TYPE = 'application/json';

/** 계약의 operation마다 한 줄인 경로 표를 만듭니다. */
export function generateRoutesSource(spec: OpenApiSpec): string {
  const routes = Object.entries(spec.paths ?? {}).flatMap(([path, item]) =>
    HTTP_METHODS.flatMap((method) => {
      const operation = item[method];
      return operation ? [route(spec, method.toUpperCase(), path, operation)] : [];
    }),
  );
  return [
    GENERATED_HEADER,
    "import type { ApiRoute } from '../api-route';",
    '',
    '/** 계약의 operation 전부. */',
    `export const apiRoutes: readonly ApiRoute[] = [${routes.join('')}];`,
  ].join('\n');
}

function route(
  spec: OpenApiSpec,
  method: string,
  pathTemplate: string,
  operation: Operation,
): string {
  const { operationId } = operation;
  if (operationId === undefined)
    throw new Error(`${method} ${pathTemplate}에 operationId가 없습니다`);

  const security = operation.security ?? spec.security ?? [];
  const requires = (scheme: string) => security.some((requirement) => scheme in requirement);
  const contentType = Object.keys(operation.requestBody?.content ?? {}).find(
    (type) => type !== JSON_TYPE,
  );
  return `${JSON.stringify({
    method,
    pathTemplate,
    operationId,
    requiresBearer: requires('bearerAuth'),
    requiresAppCheck: requires('appCheck'),
    ...(contentType === undefined ? {} : { contentType }),
  })},`;
}
