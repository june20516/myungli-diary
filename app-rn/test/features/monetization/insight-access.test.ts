import { createFakeApi, scenarioOf } from '../../support/fixture-files';

import type { components } from '@/core/api/gen/schema';
import {
  createInsightGrants,
  currentInsight,
  latestActive,
} from '@/features/monetization/application/insight-access';
import { createEntitlementsRepository } from '@/features/monetization/data/entitlements-repository';

type Insight = components['schemas']['Insight'];

const now = Date.parse('2026-10-13T03:00:00Z');
const none: Insight = { active: false };
const ad: Insight = { active: true, expiresAt: '2026-10-13T05:00:00Z', source: 'rewarded_ad' };
const pass: Insight = { active: true, expiresAt: '2026-11-12T03:00:00Z', source: 'ad_free_pass' };
const endless: Insight = { active: true, source: 'subscription' };

test('활성인 권한 가운데 가장 늦게 끝나는 것을 씁니다(#952)', () => {
  expect(latestActive([none], now)).toBeNull();
  expect(latestActive([ad, pass], now)).toBe(pass);
  expect(latestActive([pass, ad], now)).toBe(pass);
  expect(latestActive([pass, endless], now)).toBe(endless);
  expect(latestActive([endless, pass], now)).toBe(endless);
});

test('끝 시각이 되면 끝난 것입니다', () => {
  const end = Date.parse(ad.expiresAt ?? '');
  expect(latestActive([ad], end - 1)).toBe(ad);
  expect(latestActive([ad], end)).toBeNull();
});

describe('지금의 근거 열람 권한', () => {
  const me = (insight: Insight) => ({ accountId: 'a', insight });

  test('내 정보의 권한을 쓰고, 로그아웃하면 없습니다', () => {
    expect(currentInsight(me(pass), null, now)).toBe(pass);
    expect(currentInsight(null, { accountId: 'a', insight: ad }, now)).toBeNull();
  });

  test('이 실행에서 받은 권한은 같은 계정의 것만 더합니다', () => {
    expect(currentInsight(me(none), { accountId: 'b', insight: ad }, now)).toBeNull();
    expect(currentInsight(me(none), { accountId: 'a', insight: ad }, now)).toBe(ad);
  });

  test('활성이 아닌 답은 남기지 않고, 같은 권한은 다시 알리지 않습니다', () => {
    const grants = createInsightGrants();
    const { store } = grants;
    grants.record('a', none);
    expect(store.getState()).toBeNull();
    const onChange = jest.fn();
    store.subscribe(onChange);
    grants.record('a', ad);
    grants.record('a', { ...ad });
    expect(onChange).toHaveBeenCalledTimes(1);
    grants.record('b', ad);
    expect(store.getState()).toEqual({ accountId: 'b', insight: ad });
  });
});

test('이용권은 부를 때마다 묻습니다', async () => {
  const { api, server } = createFakeApi(scenarioOf('member'));
  const entitlements = createEntitlementsRepository(api);
  expect(await entitlements.fetch()).toHaveProperty('insight');
  await entitlements.fetch();
  expect(server.requestsOf('getEntitlements')).toHaveLength(2);
});
