import { matchRoute, pathParametersOf } from '@/core/api/api-route';
import { apiRoutes } from '@/core/api/gen/routes';

const match = (method: string, path: string) => {
  const route = matchRoute(method, path);
  return route && { id: route.operationId, parameters: pathParametersOf(route, path) };
};

test.each([
  ['GET', '/v1/daily/2026-10-13', 'getDaily', { date: '2026-10-13' }],
  ['GET', '/v1/calendar/2026/10', 'getCalendar', { year: '2026', month: '10' }],
  [
    'PUT',
    '/v1/daily/2026-10-13/slots/today.fortune.head/reaction',
    'putReaction',
    { date: '2026-10-13', slot: 'today.fortune.head' },
  ],
  [
    'DELETE',
    '/v1/daily/2026-10-13/slots/today.fortune.head/reaction',
    'deleteReaction',
    { date: '2026-10-13', slot: 'today.fortune.head' },
  ],
])('%s %s의 경로 매개변수를 풉니다', (method, path, id, parameters) => {
  expect(match(method, path)).toEqual({ id, parameters });
});

test('method는 소문자도 받고, method가 다르면 찾지 못합니다', () => {
  expect(matchRoute('get', '/v1/me')?.operationId).toBe('getMe');
  expect(matchRoute('DELETE', '/v1/me')?.operationId).toBe('deleteMe');
  expect(matchRoute('POST', '/v1/chart')).toBeUndefined();
});

test.each(['/v1/nope', '/v1/daily', '/v1/daily/2026-10-13/extra'])(
  '없는 경로입니다: %s',
  (path) => {
    expect(matchRoute('GET', path)).toBeUndefined();
  },
);

test('끝의 슬래시와 query는 무시합니다', () => {
  expect(matchRoute('GET', '/v1/me/')?.operationId).toBe('getMe');
  expect(matchRoute('GET', '/v1/diaries?limit=10')?.operationId).toBe('listDiaries');
});

test('표의 모든 operation이 자기 경로로 찾아집니다', () => {
  const found = apiRoutes.map(
    (route) => matchRoute(route.method, route.pathTemplate.replace(/\{[^}]+\}/g, 'x'))?.operationId,
  );

  expect(found).toEqual(apiRoutes.map((route) => route.operationId));
});
