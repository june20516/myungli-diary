import { createApiClient } from '@/core/api/client';
import { openEnumValues } from '@/core/api/gen/schema';
import { isKnown, type UnknownEnumValue } from '@/core/api/open-enum';

function clientWithRequests() {
  const requests: Request[] = [];
  const client = createApiClient({
    baseUrl: 'https://api.example.com',
    fetch: (request) => {
      requests.push(request as Request);
      return Promise.resolve(new Response(null, { status: 204 }));
    },
  });
  return { client, requests };
}

test('계약이 merge-patch로 정한 요청은 그 형식으로 보냅니다', async () => {
  const { client, requests } = clientWithRequests();

  await client.PATCH('/v1/me/profile', { body: { language: 'ko' } });

  expect(requests[0]?.url).toBe('https://api.example.com/v1/me/profile');
  expect(requests[0]?.headers.get('Content-Type')).toBe('application/merge-patch+json');
  await expect(requests[0]?.json()).resolves.toEqual({ language: 'ko' });
});

test('본문이 없는 요청에는 형식을 적지 않습니다', async () => {
  const { client, requests } = clientWithRequests();

  await client.GET('/v1/me');

  expect(requests[0]?.headers.has('Content-Type')).toBe(false);
});

test('열린 enum에서 앱이 아는 값만 가려냅니다', () => {
  expect(isKnown(openEnumValues.PurchaseStatus, 'active')).toBe(true);
  expect(isKnown(openEnumValues.PurchaseStatus, 'paused' as UnknownEnumValue)).toBe(false);
});
