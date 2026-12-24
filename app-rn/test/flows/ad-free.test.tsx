import * as Haptics from 'expo-haptics';
import { fireEvent, screen } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { inside } from '../support/chart-flow';
import { covers } from '../support/covers';
import { type Answer, openWithNetwork } from '../support/diary-flow';
import { jsonResponse, pathOfRequest, problemResponse } from '../support/fake-server';
import { endFlowTest, goTo, prepareFlowTest, press, pressTwice } from '../support/onboarding';
import { settleApp } from '../support/scenario-app';

import { OfflineError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { messagesByLanguage } from '@/core/l10n/messages';
import type { PurchaseOutcome, Purchases, StoreProduct } from '@/core/platform/purchases';
import { createDevPurchases, devProducts } from '@/dev/dev-purchases';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const { ko } = messagesByLanguage;
const BUY = 'ad-free.buy.cta';
const HISTORY = 'ad-free.history.cta';
const LEGAL = 'ad-free.legal.notice';
const REMAINING = 'ad-free.status.remaining';
const RESTORE = '/v1/billing/restore';

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
  jest.spyOn(Haptics, 'impactAsync').mockResolvedValue();
});
afterEach(() => {
  jest.restoreAllMocks();
  endFlowTest();
});

async function openAdFree(change: Partial<Purchases> = {}, scenario = 'member', answer?: Answer) {
  const app = await openWithNetwork(scenario, answer, { purchases: createDevPurchases(change) });
  await goTo('ad-free');
  return app;
}

const screenOf = () => inside('ad-free');
/** 카드의 글은 한 번에 읽도록 묶여 있어, 낭독에서 뺀 것까지 찾습니다. */
const cardPart = (testID: string) =>
  screenOf().queryByTestId(testID, { includeHiddenElements: true });
const isBuyDisabled = () =>
  (screenOf().getByTestId(BUY).props as { accessibilityState?: { disabled?: boolean } })
    .accessibilityState?.disabled === true;

/** 풀 때까지 답을 붙잡습니다. */
function gate<T>(value: T) {
  let open: () => void = () => undefined;
  const answer = new Promise<T>((resolve) => {
    open = () => {
      resolve(value);
    };
  });
  return {
    answer,
    open: () => {
      open();
    },
  };
}

/** 장부를 맞춘 뒤에는 광고 제거 기간이 있는 내 정보로 답합니다. */
function activeAfterRestore(): Answer {
  let isRestored = false;
  return async (request, server) => {
    if (pathOfRequest(request) === RESTORE) isRestored = true;
    const response = await server.send(request);
    if (!isRestored || pathOfRequest(request) !== '/v1/me') return response;
    const me = (await response.json()) as components['schemas']['Me'];
    return jsonResponse({ ...me, adFree: { active: true, expiresAt: '2026-11-12T03:00:00Z' } });
  };
}

describe('상품', () => {
  test('받는 동안 뼈대이고, 받으면 스토어의 가격과 구매 버튼입니다', async () => {
    covers({ states: ['ad-free:loading'] });
    const products = gate<StoreProduct[]>([
      { id: 'ad_free_1month', title: '광고 제거 1개월', priceLabel: '가격' },
    ]);
    await openAdFree({ products: () => products.answer });
    expectAppBarTitle('ad-free', ko.adFreeBarTitle);
    expect(screenOf().getByTestId('screen-state.loading')).toBeTruthy();
    expect(screenOf().queryByTestId(BUY)).toBeNull();

    products.open();
    await settleApp();
    expect(screenOf().queryByTestId('screen-state.loading')).toBeNull();
    expect(cardPart('ad-free.offer.head')).not.toBeNull();
    expect(screenOf().getByText('가격', { includeHiddenElements: true })).toBeTruthy();
    expect(isBuyDisabled()).toBe(false);
  });

  test('광고 제거권 id인 상품을 먼저 고릅니다', async () => {
    const product = (id: string) => ({ id, title: id, priceLabel: `${id} 가격` });
    await openAdFree({
      products: () => Promise.resolve([product('other'), product('ad_free_1month')]),
    });
    expect(
      screenOf().getByText('ad_free_1month 가격', { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  test('받지 못하면 오류이고, 다시 시도하면 다시 받습니다', async () => {
    covers({ states: ['ad-free:error'] });
    const products = jest.fn(devProducts.fail);
    await openAdFree({ products });
    expect(screenOf().getByTestId('screen-state.error')).toBeTruthy();
    expect(screenOf().queryByTestId(HISTORY)).toBeNull();
    products.mockResolvedValue([]);
    await fireEvent.press(screenOf().getByLabelText(ko.actionRetry));
    await settleApp();
    expect(products).toHaveBeenCalledTimes(2);
    expect(cardPart('ad-free.unavailable.body')).not.toBeNull();
  });

  test('살 수 있는 상품이 없으면 오류가 아니라 안내 한 줄입니다(V123, A126)', async () => {
    covers({ states: ['ad-free:empty'] });
    const { reporter } = await openAdFree({ products: devProducts.none });
    expect(cardPart('ad-free.unavailable.body')).not.toBeNull();
    expect(screenOf().queryByTestId(BUY)).toBeNull();
    expect(cardPart('ad-free.offer.period')).toBeNull();
    expect(screenOf().getByTestId(HISTORY)).toBeTruthy();
    expect(screenOf().getByTestId(LEGAL)).toBeTruthy();
    expect(reporter.errors).toEqual([]);
  });

  test('오프라인이면 안내를 붙이고 구매 버튼만 끕니다', async () => {
    covers({ states: ['ad-free:offline'] });
    await openAdFree({ products: devProducts.cut });
    expect(screenOf().getByLabelText(ko.noticeOffline)).toBeTruthy();
    expect(isBuyDisabled()).toBe(true);
    expect(cardPart('ad-free.offer.price')).toBeNull();
    expect(cardPart('ad-free.offer.period')).not.toBeNull();
    await press(HISTORY);
    expect(screen.getByTestId('purchase-history')).toBeTruthy();
  });
});

describe('이용 중', () => {
  test.each(['none', 'fail', 'cut', 'hold'] as const)(
    '상품을 받는 결과(%s)와 상관없이 끝나는 날입니다(D53)',
    async (products) => {
      covers({ decisions: ['D53'] });
      await openAdFree({ products: devProducts[products] }, 'ad-free-active');
      expect(cardPart(REMAINING)).not.toBeNull();
      expect(
        screenOf().getByText(ko.adFreeStatusRemaining({ date: '2026년 11월 12일' }), {
          includeHiddenElements: true,
        }),
      ).toBeTruthy();
      expect(screenOf().queryByTestId(BUY)).toBeNull();
      expect(screenOf().queryByLabelText(ko.actionRetry)).toBeNull();
      expect(screenOf().getByTestId(HISTORY)).toBeTruthy();
    },
  );
});

describe('구매', () => {
  test('마치면 진동하고, 장부를 맞춘 뒤 이용 중으로 바뀝니다', async () => {
    covers({ exits: ['ad-free>system-purchase'] });
    const buy = jest.fn(() => Promise.resolve<PurchaseOutcome>('bought'));
    const { server } = await openAdFree({ buy }, 'member', activeAfterRestore());
    const before = server.requestsOf('getMe').length;
    await press(BUY);
    await settleApp();
    expect(buy.mock.calls).toEqual([['ad_free_1month']]);
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
    expect(server.requestsOf('restorePurchases')).toHaveLength(1);
    expect(server.requestsOf('getMe')).toHaveLength(before + 1);
    expect(screenOf().queryByTestId(BUY)).toBeNull();
    expect(cardPart(REMAINING)).not.toBeNull();
  });

  test('장부를 맞추지 못해도 산 것이고, 내 정보를 다시 받습니다', async () => {
    const { server, network, reporter } = await openAdFree();
    const before = server.requestsOf('getMe').length;
    network.answer = (request) =>
      pathOfRequest(request) === RESTORE
        ? problemResponse(503, 'billing.provider_unavailable')
        : null;
    await press(BUY);
    await settleApp();
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
    expect(server.requestsOf('getMe')).toHaveLength(before + 1);
    expect(reporter.errors).toEqual([]);
  });

  test('그만두면 아무 일도 없습니다', async () => {
    const { server } = await openAdFree({ buy: () => Promise.resolve('cancelled') });
    const before = server.requestsOf('getMe').length;
    await press(BUY);
    await settleApp();
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
    expect(server.requestsOf('restorePurchases')).toHaveLength(0);
    expect(server.requestsOf('getMe')).toHaveLength(before);
    expect(isBuyDisabled()).toBe(false);
  });

  test('실패하면 토스트로 알리고 다시 살 수 있습니다', async () => {
    const { server, reporter } = await openAdFree({
      buy: () => Promise.reject(new OfflineError()),
    });
    await press(BUY);
    expect(screen.getByLabelText(ko.errorOffline)).toBeTruthy();
    expect(server.requestsOf('restorePurchases')).toHaveLength(0);
    expect(reporter.errors).toEqual([]);
    await settleApp();
    expect(isBuyDisabled()).toBe(false);
  });

  test('예상 밖 실패는 한 번 보고하고 일반 오류로 알립니다', async () => {
    const { reporter } = await openAdFree({
      buy: () => Promise.reject(new Error('product ad_free_1month')),
    });
    await press(BUY);
    expect(screen.getByLabelText(ko.errorUnexpected)).toBeTruthy();
    expect(reporter.errors).toHaveLength(1);
    expect(JSON.stringify(reporter.errors)).not.toContain('ad_free_1month');
  });

  test('사는 중에는 다시 살 수 없고, 화면을 떠나도 끝까지 합니다', async () => {
    const result = gate<PurchaseOutcome>('bought');
    const buy = jest.fn(() => result.answer);
    const { server } = await openAdFree({ buy }, 'member', activeAfterRestore());
    await pressTwice(screenOf().getByTestId(BUY));
    expect(isBuyDisabled()).toBe(true);
    await back.press();
    await settleApp();
    expect(screen.queryByTestId('ad-free')).toBeNull();

    // 다시 열어도 사는 중입니다.
    await goTo('ad-free');
    expect(isBuyDisabled()).toBe(true);
    result.open();
    await settleApp();
    expect(buy).toHaveBeenCalledTimes(1);
    expect(server.requestsOf('restorePurchases')).toHaveLength(1);
    expect(cardPart(REMAINING)).not.toBeNull();
  });
});

test.each([
  [HISTORY, 'purchase-history'],
  [LEGAL, 'legal'],
] as const)('%s는 %s 화면을 한 번만 엽니다', async (testID, screenId) => {
  covers({ exits: ['ad-free>purchase-history', 'ad-free>legal'] });
  await openAdFree();
  await pressTwice(screenOf().getByTestId(testID));
  expect(screen.getByTestId(screenId)).toBeTruthy();
  await back.press();
  await settleApp();
  expect(screen.queryByTestId(screenId)).toBeNull();
  expect(screenOf().getByTestId(BUY)).toBeTruthy();
});

test('로그인한 계정으로 구매 계정을 잇고, 로그아웃하면 끊습니다', async () => {
  const logIn = jest.fn(() => Promise.resolve());
  const logOut = jest.fn(() => Promise.resolve());
  await openAdFree({ logIn, logOut });
  expect(logIn.mock.calls).toEqual([['0b3f6a9e-6c1d-4f43-9a52-3c1e7d2b8a10']]);
  expect(logOut).not.toHaveBeenCalled();
  await goTo('settings');
  await press('settings.row.logout');
  await press('dialog-confirm');
  await settleApp();
  expect(screen.getByTestId('welcome')).toBeTruthy();
  expect(logOut).toHaveBeenCalledTimes(1);
});
