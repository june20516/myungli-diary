import {
  markOpenEnums,
  OPEN_ENUM_MARK,
  openEnumNames,
  resolveOpenEnums,
} from '../../../tool/api/open-enums';
import type { OpenApiSpec } from '../../../tool/api/openapi-spec';

const DESCRIPTION = [
  '호환과 버전',
  '* 열린 enum: 값이 늘어날 수 있는 응답 enum입니다. 모르는 값은 건너뜁니다.',
  '  `Code`, `Item.kind`, `Slot.reasons`의 항목, `Problem.code`입니다. 그 밖의 enum은 닫힌 enum입니다. `Closed`는 예시입니다.',
].join('\n');

const smallSpec = (description = DESCRIPTION): OpenApiSpec => ({
  info: { description },
  components: {
    schemas: {
      Code: { type: 'string', enum: ['a', 'b'] },
      Closed: { type: 'string', enum: ['x'] },
      Item: {
        type: 'object',
        properties: {
          kind: { type: 'string', enum: ['k1'] },
          code: { $ref: '#/components/schemas/Code' },
        },
      },
      Slot: {
        type: 'object',
        properties: { reasons: { type: 'array', items: { type: 'string', enum: ['r1'] } } },
      },
      Problem: { type: 'object', properties: { code: { type: 'string' } } },
    },
  },
});

const listing = (name: string) => smallSpec(`열린 enum: \`${name}\`. 그 밖의 enum`);

describe('openEnumNames', () => {
  test('"열린 enum:"부터 "그 밖의 enum" 앞까지의 이름을 순서대로 읽습니다', () => {
    expect(openEnumNames(smallSpec())).toEqual([
      'Code',
      'Item.kind',
      'Slot.reasons',
      'Problem.code',
    ]);
  });

  test('절이 없으면 실패합니다', () => {
    expect(() => openEnumNames(smallSpec('호환과 버전'))).toThrow('절을 찾지 못했습니다');
  });

  test('절은 있는데 이름이 없으면 실패합니다', () => {
    expect(() => openEnumNames(smallSpec('열린 enum: 없음. 그 밖의 enum은 닫힘'))).toThrow(
      '이름이 없습니다',
    );
  });
});

describe('resolveOpenEnums', () => {
  test('스키마, 속성, 배열 항목은 enum이고, enum 없는 string은 열린 문자열입니다', () => {
    const found = resolveOpenEnums(smallSpec()).map(({ name, node }) => [name, node?.enum]);

    expect(found).toEqual([
      ['Code', ['a', 'b']],
      ['Item.kind', ['k1']],
      ['Slot.reasons', ['r1']],
      ['Problem.code', undefined],
    ]);
  });

  test('$ref 속성이면 스키마 이름으로 적으라고 실패합니다', () => {
    expect(() => resolveOpenEnums(listing('Item.code'))).toThrow('$ref');
  });

  test.each(['Nope', 'Item.nope', 'A.b.c'])('없는 스키마나 속성이면 실패합니다: %s', (name) => {
    expect(() => resolveOpenEnums(listing(name))).toThrow(name);
  });

  test('enum도 string도 아니면 실패합니다', () => {
    expect(() => resolveOpenEnums(listing('Item'))).toThrow('enum도 string도 아닙니다');
  });
});

test('markOpenEnums는 열린 enum 노드에만 표시를 달고 원본은 바꾸지 않습니다', () => {
  const spec = smallSpec();
  const schemas = markOpenEnums(spec).components?.schemas;

  expect(schemas?.Code?.[OPEN_ENUM_MARK]).toBe(true);
  expect(schemas?.Item?.properties?.kind?.[OPEN_ENUM_MARK]).toBe(true);
  expect(schemas?.Slot?.properties?.reasons?.[OPEN_ENUM_MARK]).toBeUndefined();
  expect(schemas?.Slot?.properties?.reasons?.items?.[OPEN_ENUM_MARK]).toBe(true);
  expect(schemas?.Closed?.[OPEN_ENUM_MARK]).toBeUndefined();
  expect(schemas?.Problem?.properties?.code?.[OPEN_ENUM_MARK]).toBeUndefined();
  expect(spec).toEqual(smallSpec());
});
