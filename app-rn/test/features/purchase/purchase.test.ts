import { createFakeApi, scenarioOf } from '../../support/fixture-files';

import { messagesByLanguage } from '@/core/l10n/messages';
import { createPurchaseRepository } from '@/features/purchase/data/purchase-repository';
import {
  adFreeExpiryText,
  adFreeProductIdsFrom,
  FAKE_AD_FREE_PRODUCT_ID,
  purchaseProductName,
  purchaseStatusLabel,
} from '@/features/purchase/model/purchase-labels';

const { ko } = messagesByLanguage;

describe('구매 내역', () => {
  const setUp = () => {
    const { api, server } = createFakeApi(scenarioOf('ad-free-active'));
    return { purchases: createPurchaseRepository(api), server };
  };

  test('server의 순서 그대로입니다', async () => {
    const list = await setUp().purchases.list();
    expect(list.map(({ status }) => status)).toEqual(['active', 'refunded', 'expired', 'expired']);
  });

  test('구매를 다시 맞추게 합니다', async () => {
    const { purchases, server } = setUp();
    await purchases.reconcile();
    expect(server.requestsOf('restorePurchases')).toHaveLength(1);
  });
});

test('광고 제거권 상품 id는 쉼표로 나누고, 대역 모드에서만 기본값이 있습니다', () => {
  expect([...adFreeProductIdsFrom(' a, b ,,', 'http')]).toEqual(['a', 'b']);
  expect([...adFreeProductIdsFrom('', 'http')]).toEqual([]);
  expect([...adFreeProductIdsFrom('', 'fake')]).toEqual([FAKE_AD_FREE_PRODUCT_ID]);
  expect([...adFreeProductIdsFrom('x', 'fake')]).toEqual(['x']);
});

test('상품 이름은 앱 문구, 스토어 이름, id 순서로 찾습니다', () => {
  const products = {
    adFreeProductIds: new Set(['ad_free_1month']),
    storeProducts: [
      { id: 'ad_free_1month', title: '다른 이름' },
      { id: 'other', title: '스토어 이름' },
    ],
  };
  expect(purchaseProductName(ko, 'ad_free_1month', products)).toBe('광고 제거 1개월');
  expect(purchaseProductName(ko, 'other', products)).toBe('스토어 이름');
  expect(purchaseProductName(ko, 'unknown_id', products)).toBe('unknown_id');
});

test('상태 낱말은 네 가지이고, 평생 소유와 모르는 값에는 없습니다', () => {
  const labelOf = (status: string) =>
    purchaseStatusLabel(ko, status as Parameters<typeof purchaseStatusLabel>[1]);
  expect(['active', 'pending', 'expired', 'refunded'].map(labelOf)).toEqual([
    '사용 중',
    '사용 전',
    '만료',
    '환불',
  ]);
  expect(labelOf('owned')).toBeNull();
  expect(labelOf('new_status')).toBeNull();
});

test('광고 제거권이 끝나는 날은 프로필 시간대의 날짜이고, 활성일 때만 있습니다', () => {
  const adFree = { active: true, expiresAt: '2026-11-12T20:00:00Z' };
  expect(adFreeExpiryText('ko', adFree, 'Asia/Seoul')).toBe('2026년 11월 13일');
  expect(adFreeExpiryText('en', adFree, 'America/New_York')).toBe('Nov 12, 2026');
  expect(adFreeExpiryText('ko', { ...adFree, active: false }, 'Asia/Seoul')).toBeNull();
});
