import type { OpenApiSpec, SchemaNode } from './openapi-spec';

/** 생성용 계약 사본에서 열린 enum 노드에 다는 표시. */
export const OPEN_ENUM_MARK = 'x-myungli-open-enum';

const LIST_START = '열린 enum:';
const LIST_END = '그 밖의 enum';

/**
 * 계약이 열린 enum으로 정한 이름을 적힌 순서대로 읽습니다(`info.description`, 결정 A66).
 * 이름은 스키마(`NoticeCode`)나 스키마의 속성(`Insight.source`)이고, 배열 속성은 그 항목을 뜻합니다.
 */
export function openEnumNames(spec: OpenApiSpec): string[] {
  const description = spec.info?.description ?? '';
  const start = description.indexOf(LIST_START);
  const end = description.indexOf(LIST_END, start);
  if (start < 0 || end < 0) {
    throw new Error(`계약 설명에서 "${LIST_START}" … "${LIST_END}" 절을 찾지 못했습니다`);
  }
  const names = [...description.slice(start, end).matchAll(/`([^`]+)`/g)].map(
    ([, name]) => name ?? '',
  );
  if (names.length === 0) throw new Error('열린 enum 절에 이름이 없습니다');
  return names;
}

export interface OpenEnumTarget {
  /** 계약에 적힌 이름(예 `FocusSlot.reasons`). */
  name: string;
  /** `enum`이 있는 노드. `Problem.code`처럼 enum 없는 string이면 없습니다. */
  node?: SchemaNode & { enum: string[] };
}

/** 열린 enum 이름을 모두 계약 노드로 찾습니다. */
export function resolveOpenEnums(spec: OpenApiSpec): OpenEnumTarget[] {
  return openEnumNames(spec).map((name) => resolveOpenEnum(spec, name));
}

function resolveOpenEnum(spec: OpenApiSpec, name: string): OpenEnumTarget {
  const [schemaName = '', propertyName, ...rest] = name.split('.');
  if (rest.length > 0)
    throw new Error(`열린 enum "${name}": 스키마나 스키마.속성만 쓸 수 있습니다`);

  const schema = spec.components?.schemas?.[schemaName];
  const field = propertyName === undefined ? schema : schema?.properties?.[propertyName];
  if (!field) throw new Error(`열린 enum "${name}": 계약에 그 스키마나 속성이 없습니다`);

  const node = field.type === 'array' ? field.items : field;
  if (!node) throw new Error(`열린 enum "${name}": 배열 항목이 없습니다`);
  if (node.$ref !== undefined) {
    // 참조된 enum은 쓰는 곳이 여럿일 수 있어 스키마 이름으로 적힌 경우만 받습니다.
    throw new Error(`열린 enum "${name}": $ref 속성입니다. 참조된 스키마 이름으로 적어야 합니다`);
  }
  if (node.enum) return { name, node: node as SchemaNode & { enum: string[] } };
  if (node.type === 'string') return { name };
  throw new Error(`열린 enum "${name}": enum도 string도 아닙니다`);
}

/** 열린 enum 노드에 표시를 단 사본을 돌려줍니다. 받은 계약은 바꾸지 않습니다. */
export function markOpenEnums(spec: OpenApiSpec): OpenApiSpec {
  const copy = structuredClone(spec);
  for (const { node } of resolveOpenEnums(copy)) {
    if (node) node[OPEN_ENUM_MARK] = true;
  }
  return copy;
}
