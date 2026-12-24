import { fireEvent, screen } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { inside } from '../support/chart-flow';
import { covers } from '../support/covers';
import { type Answer, changingProfile, openWithNetwork } from '../support/diary-flow';
import { jsonResponse, pathOfRequest, problemResponse } from '../support/fake-server';
import { endFlowTest, goTo, prepareFlowTest, pressTwice } from '../support/onboarding';
import { settleApp } from '../support/scenario-app';

import { OfflineError, UnexpectedError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { messagesByLanguage } from '@/core/l10n/messages';
import type { Purchases, StoreProduct } from '@/core/platform/purchases';
import { createDevPurchases } from '@/dev/dev-purchases';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

type Purchase = components['schemas']['Purchase'];

const { ko } = messagesByLanguage;
const NOTICE = 'purchase-history.missing.notice';
const LIST = '/v1/me/purchases';
const RESTORE = '/v1/billing/restore';

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
});
afterEach(endFlowTest);

async function openHistory(
  answer?: Answer,
  change: Partial<Purchases> = {},
  scenario = 'ad-free-active',
) {
  const app = await openWithNetwork(scenario, answer, { purchases: createDevPurchases(change) });
  const meCount = app.server.requestsOf('getMe').length;
  await goTo('purchase-history');
  await settleApp();
  return { ...app, reloadCount: () => app.server.requestsOf('getMe').length - meCount };
}

const screenOf = () => inside('purchase-history');
const rows = () => screenOf().queryAllByTestId('purchase-row');
const rowNames = () => rows().map(({ props }) => props.accessibilityLabel as string);
const textOf = (text: string) => screenOf().queryAllByText(text, { includeHiddenElements: true });

const failing =
  (path: string, fail: () => Response | Promise<Response>): Answer =>
  (request) =>
    pathOfRequest(request) === path ? fail() : null;
const unavailable = () => problemResponse(503, 'billing.provider_unavailable');
const answering = (...items: Purchase[]): Answer => failing(LIST, () => jsonResponse({ items }));

const purchase = (change: Partial<Purchase> = {}): Purchase => ({
  productId: 'ad_free_1month',
  purchasedAt: '2026-10-12T03:00:00Z',
  status: 'active',
  ...change,
});

describe('목록', () => {
  test('구매마다 이름, 상태, 구매일과 사용 기간이고 아래에 안내가 있습니다', async () => {
    await openHistory();
    expectAppBarTitle('purchase-history', ko.purchaseHistoryBarTitle);
    expect(rows()).toHaveLength(4);
    expect(textOf(ko.purchaseProductAdFreeMonth)).toHaveLength(4);
    expect(textOf(ko.purchaseStatusActive)).toHaveLength(1);
    expect(textOf(ko.purchaseStatusRefunded)).toHaveLength(1);
    expect(textOf(ko.purchaseStatusExpired)).toHaveLength(2);
    expect(textOf(ko.purchaseMetaPurchased({ date: '2026. 10. 12.' }))).toHaveLength(1);
    expect(
      textOf(ko.purchaseMetaPeriod({ start: '2026. 10. 12.', end: '2026. 11. 12.' })),
    ).toHaveLength(1);
    expect(screenOf().getByTestId(NOTICE)).toBeTruthy();
    expect(screenOf().getByTestId(NOTICE)).not.toHaveStyle({ textAlign: 'center' });
  });

  test('server가 준 순서 그대로이고, 합친 구매는 구매일이 사용 기간보다 이를 수 있습니다', async () => {
    await openHistory(
      answering(
        purchase({
          status: 'pending',
          period: { startsAt: '2026-10-13T03:00:00Z', endsAt: '2026-11-13T03:00:00Z' },
        }),
        purchase({ status: 'expired', purchasedAt: '2026-09-01T03:00:00Z' }),
        purchase({
          purchasedAt: '2026-10-01T03:00:00Z',
          period: { startsAt: '2026-10-05T03:00:00Z', endsAt: '2026-11-05T03:00:00Z' },
        }),
      ),
    );
    const [pending, expired, merged] = rowNames();
    expect(pending).toContain(ko.purchaseStatusPending);
    expect(expired).toContain(ko.purchaseMetaPurchased({ date: '2026. 9. 1.' }));
    expect(merged).toContain(ko.purchaseMetaPurchased({ date: '2026. 10. 1.' }));
    expect(merged).toContain(ko.purchaseMetaPeriod({ start: '2026. 10. 5.', end: '2026. 11. 5.' }));
  });

  test('평생 소유와 모르는 상태에는 상태 낱말이 없습니다', async () => {
    await openHistory(
      answering(
        purchase({ status: 'owned' }),
        purchase({ productId: 'other_product', status: 'brand_new' as Purchase['status'] }),
      ),
    );
    expect(rows()).toHaveLength(2);
    expect(screenOf().queryAllByTestId('purchase-status')).toHaveLength(0);
    // 스토어에도 없는 상품은 id 그대로입니다.
    expect(textOf('other_product')).toHaveLength(1);
  });

  test('날짜는 프로필이 아니라 기기의 시간대입니다', async () => {
    const newYork = changingProfile((profile) => ({
      ...profile,
      currentTimezone: 'America/New_York',
    }));
    // 서울은 13일, 뉴욕은 12일입니다.
    const list = answering(purchase({ purchasedAt: '2026-10-12T15:30:00Z' }));
    await openHistory((request, server) => list(request, server) ?? newYork(request, server));
    expect(textOf(ko.purchaseMetaPurchased({ date: '2026. 10. 13.' }))).toHaveLength(1);
  });

  test('광고 제거권만 있으면 스토어 상품을 받지 않습니다', async () => {
    const products = jest.fn(() => Promise.resolve<StoreProduct[]>([]));
    await openHistory(undefined, { products });
    expect(products).not.toHaveBeenCalled();
  });

  test('스토어 이름이 필요하면 이름이 올 때까지 받는 중입니다', async () => {
    let answer: (products: StoreProduct[]) => void = () => undefined;
    const products = () =>
      new Promise<StoreProduct[]>((resolve) => {
        answer = resolve;
      });
    await openHistory(answering(purchase({ productId: 'store_x' })), { products });
    expect(screenOf().getByTestId('screen-state.loading')).toBeTruthy();
    answer([{ id: 'store_x', title: '스토어 이름', priceLabel: '가격' }]);
    await settleApp();
    expect(textOf('스토어 이름')).toHaveLength(1);
    expect(textOf('store_x')).toHaveLength(0);
  });
});

describe('빈 목록, 받는 중, 실패', () => {
  test('비었으면 안내를 가운데에 둡니다(V128)', async () => {
    covers({ states: ['purchase-history:empty'] });
    await openHistory(undefined, {}, 'member');
    expect(rows()).toHaveLength(0);
    expect(screenOf().getByTestId('purchase-history.empty.body')).toBeTruthy();
    expect(screenOf().getByTestId(NOTICE)).toHaveStyle({ textAlign: 'center' });
  });

  test('받는 동안은 뼈대뿐입니다', async () => {
    covers({ states: ['purchase-history:loading'] });
    await openHistory(undefined, { sync: () => new Promise(() => undefined) });
    expect(screenOf().getByTestId('screen-state.loading')).toBeTruthy();
    expect(screenOf().queryByTestId(NOTICE)).toBeNull();
  });

  test('받지 못하면 오류이고, 다시 시도하면 스토어부터 다시 맞춥니다', async () => {
    covers({ states: ['purchase-history:error'] });
    const sync = jest.fn(() => Promise.resolve());
    const { network } = await openHistory(failing(LIST, unavailable), { sync });
    expect(screenOf().getByTestId('screen-state.error')).toBeTruthy();
    expect(screenOf().queryByTestId(NOTICE)).toBeNull();
    expect(sync).toHaveBeenCalledTimes(1);
    network.answer = () => null;
    await fireEvent.press(screenOf().getByLabelText(ko.actionRetry));
    await settleApp();
    expect(sync).toHaveBeenCalledTimes(2);
    expect(rows()).toHaveLength(4);
    expect(screenOf().getByTestId(NOTICE)).toBeTruthy();
  });

  test('오프라인이면 오프라인 안내입니다', async () => {
    covers({ states: ['purchase-history:offline'] });
    await openHistory(failing(LIST, () => Promise.reject(new OfflineError())));
    expect(screenOf().getByLabelText(ko.errorOffline)).toBeTruthy();
    expect(screenOf().queryByTestId(NOTICE)).toBeNull();
  });
});

describe('장부 맞추기(A76)', () => {
  test('스토어, server 순서로 맞춘 뒤 내역을 받고 내 정보를 다시 받습니다', async () => {
    const order: string[] = [];
    const { reloadCount } = await openHistory(
      (request) => {
        const path = pathOfRequest(request);
        if (path === LIST || path === RESTORE) order.push(path);
        return null;
      },
      {
        sync: () => {
          order.push('sync');
          return Promise.resolve();
        },
      },
    );
    expect(order).toEqual(['sync', RESTORE, LIST]);
    expect(reloadCount()).toBe(1);
  });

  test('맞추지 못해도 내역은 보이고 보고하지 않습니다', async () => {
    const { reporter, reloadCount } = await openHistory(failing(RESTORE, unavailable), {
      sync: () => Promise.reject(new OfflineError()),
    });
    expect(rows()).toHaveLength(4);
    expect(reloadCount()).toBe(0);
    expect(reporter.errors).toEqual([]);
  });

  test('예상 밖 오류는 구매 정보 없이 한 번 보고합니다', async () => {
    const { reporter } = await openHistory(undefined, {
      sync: () => Promise.reject(new UnexpectedError(new Error('product ad_free_1month'))),
    });
    expect(rows()).toHaveLength(4);
    expect(reporter.errors).toHaveLength(1);
    expect(JSON.stringify(reporter.errors)).not.toContain('ad_free_1month');
  });
});

test('문의하기는 문의 화면을 한 번만 엽니다(D89 ④, D102)', async () => {
  covers({ exits: ['purchase-history>contact'], decisions: ['D102'] });
  await openHistory();
  await pressTwice(screenOf().getByTestId('purchase-history.contact'));
  expect(screen.getByTestId('contact')).toBeTruthy();
  await back.press();
  await settleApp();
  expect(screen.queryByTestId('contact')).toBeNull();
  expect(rows()).toHaveLength(4);
});
