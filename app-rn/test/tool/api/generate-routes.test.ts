import { generateRoutesSource } from '../../../tool/api/generate-routes';
import { GENERATED_HEADER } from '../../../tool/api/generated-header';

const security = [{ bearerAuth: [] }];

test('첫 줄이 생성 안내이고 operation마다 한 항목을 만듭니다', () => {
  const source = generateRoutesSource({
    security,
    paths: {
      '/v1/me': { get: { operationId: 'getMe' }, delete: { operationId: 'deleteMe' } },
      '/v1/daily/{date}': { get: { operationId: 'getDaily' } },
    },
  });

  expect(source.split('\n')[0]).toBe(GENERATED_HEADER);
  expect(source).toContain('"method":"GET","pathTemplate":"/v1/me","operationId":"getMe"');
  expect(source).toContain('"method":"DELETE","pathTemplate":"/v1/me","operationId":"deleteMe"');
  expect(source).toContain(
    '"method":"GET","pathTemplate":"/v1/daily/{date}","operationId":"getDaily"',
  );
});

test('operation의 security가 있으면 그것을, 없으면 전역을 따릅니다', () => {
  const source = generateRoutesSource({
    security,
    paths: {
      '/a': {
        get: { operationId: 'inherits' },
        post: { operationId: 'open', security: [] },
        put: { operationId: 'appCheckOnly', security: [{ appCheck: [] }] },
      },
    },
  });

  expect(source).toContain('"inherits","requiresBearer":true,"requiresAppCheck":false');
  expect(source).toContain('"open","requiresBearer":false,"requiresAppCheck":false');
  expect(source).toContain('"appCheckOnly","requiresBearer":false,"requiresAppCheck":true');
});

test('본문이 JSON이 아니면 그 형식을 적습니다', () => {
  const body = (type: string) => ({ operationId: type, requestBody: { content: { [type]: {} } } });
  const source = generateRoutesSource({
    paths: {
      '/a': { post: body('application/json'), patch: body('application/merge-patch+json') },
    },
  });

  expect(source.match(/contentType/g)).toHaveLength(1);
  expect(source).toContain('"contentType":"application/merge-patch+json"');
});

test('operationId가 없으면 실패합니다', () => {
  expect(() => generateRoutesSource({ paths: { '/x': { get: {} } } })).toThrow(
    'operationId가 없습니다',
  );
});
