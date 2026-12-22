import { parse } from 'yaml';

/** 계약 파일 경로(저장소 루트 기준). */
export const OPENAPI_PATH = 'server/api/openapi.yaml';

/** 이 도구들이 읽는 만큼만 적은 스키마 노드. */
export interface SchemaNode {
  $ref?: string;
  type?: string;
  enum?: string[];
  items?: SchemaNode;
  properties?: Record<string, SchemaNode>;
  [extension: `x-${string}`]: unknown;
}

export type SecurityRequirement = Record<string, string[]>;

export interface Operation {
  operationId?: string;
  security?: SecurityRequirement[];
  requestBody?: { content?: Record<string, unknown> };
}

export const HTTP_METHODS = ['get', 'put', 'post', 'delete', 'patch'] as const;
export type PathItem = Partial<Record<(typeof HTTP_METHODS)[number], Operation>>;

export interface OpenApiSpec {
  info?: { description?: string };
  security?: SecurityRequirement[];
  paths?: Record<string, PathItem>;
  components?: { schemas?: Record<string, SchemaNode> };
}

export function parseOpenApi(source: string): OpenApiSpec {
  return parse(source) as OpenApiSpec;
}
