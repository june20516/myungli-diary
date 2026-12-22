import openapiTS, { astToString, type OpenAPI3 } from 'openapi-typescript';
import ts from 'typescript';

import { GENERATED_HEADER } from './generated-header';
import { markOpenEnums, OPEN_ENUM_MARK, resolveOpenEnums } from './open-enums';
import type { OpenApiSpec, SchemaNode } from './openapi-spec';

const { factory } = ts;

/** 계약의 타입과, 열린 enum에서 앱이 아는 값의 목록을 만듭니다. */
export async function generateSchemaSource(spec: OpenApiSpec): Promise<string> {
  const ast = await openapiTS(markOpenEnums(spec) as unknown as OpenAPI3, {
    // 기본값이 있어도 계약의 `required`대로 둡니다.
    defaultNonNullable: false,
    transform: (schema) => openEnumType(schema as SchemaNode),
  });
  return [
    GENERATED_HEADER,
    "import type { UnknownEnumValue } from '../open-enum';",
    astToString(ast),
    openEnumValues(spec),
  ].join('\n\n');
}

/** 표시된 enum이면 `'a' | 'b' | UnknownEnumValue`. 배열은 항목에 transform이 불리지 않아 여기서 함께 봅니다. */
function openEnumType(schema: SchemaNode): ts.TypeNode | undefined {
  if (schema.type === 'array') {
    const item = schema.items && openEnumType(schema.items);
    return item && factory.createArrayTypeNode(item);
  }
  if (!(OPEN_ENUM_MARK in schema)) return undefined;
  return factory.createUnionTypeNode([
    ...(schema.enum ?? []).map((value) =>
      factory.createLiteralTypeNode(factory.createStringLiteral(value)),
    ),
    factory.createTypeReferenceNode('UnknownEnumValue'),
  ]);
}

function openEnumValues(spec: OpenApiSpec): string {
  const entries = resolveOpenEnums(spec).flatMap(({ name, node }) =>
    node ? [`${JSON.stringify(name)}: ${JSON.stringify(node.enum)},`] : [],
  );
  return [
    '/** 열린 enum마다 앱이 아는 값. `isKnown`에 넘깁니다. */',
    'export const openEnumValues = {',
    ...entries,
    '} as const;',
  ].join('\n');
}
