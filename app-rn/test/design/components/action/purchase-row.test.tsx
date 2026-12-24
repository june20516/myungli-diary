import { render, screen, within } from '@testing-library/react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import {
  type Purchase,
  PurchaseRowGroup,
  PurchaseRowGroupSkeleton,
} from '@/design/components/action/purchase-row';
import { koType, lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const purchased = '2026. 10. 13. 구매';
const period = '2026. 10. 13.~2026. 11. 13.';
const row = (props: Partial<Purchase> = {}): Purchase => ({
  product: '광고 제거 1개월',
  purchased,
  period,
  ...props,
});
const show = (...rows: Purchase[]) =>
  render(
    <DesignHarness>
      <PurchaseRowGroup rows={rows} />
    </DesignHarness>,
  );

beforeEach(() => {
  setFontScale(1);
});

test('카드 한 장에 담고, 줄 사이에만 들이지 않은 구분선이 있습니다(V135)', async () => {
  await show(row(), row(), row());
  expect(flatStyle(screen.getByTestId('purchase-rows'))).toMatchObject({
    backgroundColor: colors.bgSheet,
    paddingHorizontal: 16,
  });
  const dividers = screen.getAllByTestId('list-divider');
  expect(dividers.map((divider) => flatStyle(divider).marginHorizontal)).toEqual([0, 0]);
});

test('사용 중만 채운 알약이고, 그 밖의 상태는 글자이며, 없으면 자리도 없습니다', async () => {
  await show(row({ status: '사용 중', isActive: true }), row({ status: '만료' }), row());
  expect(screen.getAllByTestId('purchase-status', HIDDEN)).toHaveLength(2);
  const pill = screen.getByTestId('purchase-status-active', HIDDEN);
  expect(flatStyle(pill)).toMatchObject({
    backgroundColor: colors.actionPrimary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    gap: 4,
  });
  expect(within(pill).getByTestId('icon-sealCheck-fill', HIDDEN)).toBeTruthy();
  expect(flatStyle(within(pill).getByText('사용 중', HIDDEN))).toMatchObject({
    color: colors.actionOnPrimary,
  });
  expect(within(pill).queryByText('만료', HIDDEN)).toBeNull();
  expect(flatStyle(screen.getByText('만료', HIDDEN))).toMatchObject({
    color: colors.textSecondary,
    textAlign: 'right',
  });
});

test('구매일과 사용 기간은 2 간격의 두 줄이고, 기간이 없으면 한 줄입니다(W44)', async () => {
  await show(row());
  const parent = screen.getByText(purchased, HIDDEN).parent;
  expect(flatStyle(parent as never)).toMatchObject({ marginTop: 4, gap: 2 });
  expect(screen.getByText(period, HIDDEN)).toBeTruthy();
  await screen.unmount();
  await show(row({ period: undefined }));
  expect(screen.queryByText(period, HIDDEN)).toBeNull();
});

test('긴 상품 이름은 말줄임 없이 줄을 바꿉니다', async () => {
  const product =
    '아주아주아주 긴 스토어 상품 이름이 한 줄에 다 들어가지 않을 만큼 길게 이어집니다';
  await show(row({ product, status: '사용 중', isActive: true }));
  expect(screen.getByText(product, HIDDEN).props).not.toHaveProperty('numberOfLines');
});

test.each([1, 1.3, 2])(
  '상태는 상품 첫 줄의 가운데에 맞고 폭은 100까지입니다(%s배)',
  async (scale) => {
    setFontScale(scale);
    await show(row({ status: '만료' }));
    expect(flatStyle(screen.getByTestId('purchase-status', HIDDEN))).toMatchObject({
      justifyContent: 'center',
      maxWidth: 100,
      minHeight: expect.closeTo(koType.subtitle.lineHeight * scale) as number,
    });
  },
);

test('한 줄을 한 번에 읽고 누를 수 없습니다', async () => {
  await show(row({ status: '사용 중', isActive: true }));
  expect(
    screen.getByLabelText(`광고 제거 1개월, 사용 중, ${purchased}, ${period}`),
  ).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.queryByText('사용 중')).toBeNull();
});

test('불러오는 중에는 카드가 화면 아래까지 늘어나고, 줄이 있으면 제 높이입니다', async () => {
  const cardGrow = () => flatStyle(screen.getByTestId('purchase-rows', HIDDEN)).flexGrow;
  await render(
    <DesignHarness>
      <PurchaseRowGroupSkeleton />
    </DesignHarness>,
  );
  expect(cardGrow()).toBe(1);
  await show(row());
  expect(cardGrow()).toBeUndefined();
});

test('불러오는 중: 세 줄마다 뼈 셋', async () => {
  await render(
    <DesignHarness>
      <PurchaseRowGroupSkeleton />
    </DesignHarness>,
  );
  expect(screen.getAllByTestId('purchase-row')).toHaveLength(3);
  expect(screen.getAllByTestId('list-divider')).toHaveLength(2);
  const widths = screen
    .getAllByTestId('skeleton-bone', HIDDEN)
    .map((bone) => flatStyle(bone).width);
  expect(widths).toHaveLength(9);
  expect(widths.slice(0, 3)).toEqual(['100%', '60%', '60%']);
});
