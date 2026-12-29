import { fireEvent, render, screen } from '@testing-library/react-native';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
  setFontScale,
} from '../../../support/design-harness';

import {
  OfferCard,
  type OfferCardProps,
  OfferCardSkeleton,
} from '@/design/components/action/offer-card';
import { unlockRule } from '@/design/elements/unlock-mark';
import { patterns, patternValues } from '@/design/interaction/patterns';
import { koType, lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const head = '한 달 동안 광고 없이, 근거와 해석까지 모두 열어 봐요.';
const price = '₩1,000';
const period = '구매한 날부터 1개월';
const renewal = '기간이 끝나도 자동으로 결제되지 않습니다';
const remaining = '2026년 12월 17일까지';
const benefit = '광고 없이, 근거와 해석도 모두 열려 있어요.';
const unavailableNote = '지금은 광고 제거권을 구매할 수 없어요.';

const onBuy = jest.fn();
const onHistory = jest.fn();
const onLegal = jest.fn();
const common = {
  head,
  historyLabel: '구매 내역',
  onHistory,
  legalNotice: '구매 전에 약관을 확인해 주세요.',
  onLegal,
};
type OfferedState = 'available' | 'purchasing' | 'offline';
const offered = (state: OfferedState): Extract<OfferCardProps, { state: OfferedState }> => ({
  ...common,
  state,
  price,
  period,
  renewal,
  buyLabel: '구매하기',
  onBuy,
});
const active = (props: { benefit?: string; justPurchased?: boolean } = {}): OfferCardProps => ({
  ...common,
  state: 'active',
  statusLabel: '사용 중',
  remaining,
  benefit,
  ...props,
});
const unavailable: OfferCardProps = { ...common, state: 'unavailable', unavailableNote };

const card = (props: OfferCardProps) => (
  <DesignHarness>
    <OfferCard {...props} />
  </DesignHarness>
);
const has = (testID: string) => screen.queryByTestId(testID, HIDDEN) !== null;
const styleOf = (testID: string) => flatStyle(screen.getByTestId(testID, HIDDEN));
const buy = () => screen.queryByTestId('ad-free.buy.cta');
const BUSY = '처리 중';

beforeEach(() => {
  setFontScale(1);
  jest.clearAllMocks();
});

describe('살 수 있음', () => {
  test('가격, 확인 두 줄, 구매 버튼이고 이용 중 표시가 없습니다', async () => {
    await render(card(offered('available')));
    for (const text of [head, price, period, renewal])
      expect(screen.getByText(text, HIDDEN)).toBeTruthy();
    expect(has('offer-card-owned')).toBe(false);
    await fireEvent.press(screen.getByRole('button', { name: '구매하기' }));
    expect(onBuy).toHaveBeenCalledTimes(1);
  });

  test('카드의 글을 한 번에 읽고 버튼은 따로 읽습니다', async () => {
    await render(card(offered('available')));
    expect(screen.getByLabelText([head, price, period, renewal].join(', '))).toBeOnTheScreen();
    for (const text of [head, price, period, renewal]) expect(screen.queryByText(text)).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  test('확인 두 줄은 가격 아래 8에서 4 간격이고, 확인 표시는 16입니다(V135)', async () => {
    await render(card(offered('available')));
    expect(styleOf('offer-card-terms')).toMatchObject({ marginTop: 8, gap: 4 });
    const checks = screen.getAllByTestId('icon-check-regular', HIDDEN);
    expect(checks.map((check) => flatStyle(check).width)).toEqual([16, 16]);
    expect(flatStyle(screen.getByText(period, HIDDEN))).toMatchObject({
      fontSize: koType.bodyUi.fontSize,
      color: colors.textPrimary,
    });
    expect(flatStyle(screen.getByText(price, HIDDEN))).toMatchObject({
      fontVariant: ['tabular-nums'],
    });
  });

  test('받지 못한 글은 줄과 간격까지 없고, 읽는 이름에도 없습니다', async () => {
    await render(card({ ...offered('offline'), price: undefined, renewal: undefined }));
    expect(has('ad-free.offer.price')).toBe(false);
    // 가격이 없으면 확인 줄이 가격 자리에서 시작합니다.
    expect(styleOf('offer-card-terms').marginTop).toBe(16);
    expect(screen.getByLabelText(`${head}, ${period}`)).toBeOnTheScreen();
    await screen.unmount();
    await render(
      card({ ...offered('offline'), price: undefined, period: undefined, renewal: undefined }),
    );
    expect(has('offer-card-terms')).toBe(false);
    expect(screen.getByLabelText(head)).toBeOnTheScreen();
  });

  test('처리 중에는 구매 버튼을 누를 수 없습니다', async () => {
    await render(card(offered('purchasing')));
    await fireEvent.press(screen.getByRole('button', { name: BUSY }));
    expect(onBuy).not.toHaveBeenCalled();
  });

  test('오프라인이면 구매 버튼만 꺼집니다', async () => {
    await render(card(offered('offline')));
    expect(buy()).toBeDisabled();
    await fireEvent.press(screen.getByRole('button', { name: '구매 내역' }));
    expect(onHistory).toHaveBeenCalledTimes(1);
  });
});

describe('이용 중(V135)', () => {
  test('가격과 구매 버튼 대신 끝나는 날과 혜택, 왼쪽 세로선이 있습니다', async () => {
    await render(card(active()));
    expect(buy()).toBeNull();
    expect(has('ad-free.offer.price')).toBe(false);
    expect(has('offer-card-terms')).toBe(false);
    expect(has('unlock-mark-title')).toBe(true);
    expect(has('unlock-mark-rule')).toBe(true);
    expect(styleOf('ad-free.status.remaining').marginTop).toBe(4);
    expect(flatStyle(screen.getByText(benefit, HIDDEN))).toMatchObject({
      color: colors.textSecondary,
      fontSize: koType.captionLg.fontSize,
    });
    expect(
      screen.getByLabelText([head, '사용 중', remaining, benefit].join(', ')),
    ).toBeOnTheScreen();
    expect(screen.queryByLabelText('사용 중')).toBeNull();
  });

  test('스미는 자리가 왼쪽 밖의 세로선까지 품습니다(Android)', async () => {
    await render(card(active()));
    const { paddingHorizontal } = styleOf('offer-card-seep-area');
    expect(paddingHorizontal).toBeGreaterThanOrEqual(-unlockRule.offsetStart);
    // 흐리는 층은 바깥 상자의 안쪽 여백을 품지 않으므로 여백은 자식에 있어야 합니다.
    expect(styleOf('offer-card-action')).toMatchObject({
      marginHorizontal: -Number(paddingHorizontal),
    });
    expect(styleOf('offer-card-action')).not.toHaveProperty('paddingHorizontal');
  });

  test('혜택이 비면 그리지 않습니다', async () => {
    await render(card(active({ benefit: '' })));
    expect(screen.getByLabelText([head, '사용 중', remaining].join(', '))).toBeOnTheScreen();
  });
});

describe('구매를 마친 뒤', () => {
  const bands = () => screen.queryAllByTestId('unlock-glint-band', HIDDEN).length;
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  test('이용 중 표시가 스며 나타나고, 다 나타난 뒤 반짝임이 한 번만 지나갑니다', async () => {
    await render(card(offered('purchasing')));
    await screen.rerender(card(active({ justPurchased: true })));
    const { duration } = patterns.appearSeep;
    await advanceTime(duration / 2);
    const mark = screen.getByTestId('offer-card-action');
    expect(animatedStyle(mark).opacity).toBeLessThan(1);
    expect(bands()).toBe(0);
    await advanceTime(duration / 2 + 300);
    expect(animatedStyle(mark).opacity).toBe(1);
    expect(bands()).toBe(1);
    await advanceTime(patterns.unlockGlint.duration);
    expect(bands()).toBe(0);
    for (let beat = 0; beat < 3; beat++) {
      await advanceTime(patternValues.glint.interval);
      expect(bands()).toBe(0);
    }
  });

  test('이미 이용 중으로 열면 반짝이지 않습니다', async () => {
    await render(card(active()));
    for (let beat = 0; beat < 4; beat++) {
      await advanceTime(5000);
      expect(bands()).toBe(0);
    }
  });
});

test('상품이 없으면 가격과 구매 버튼 대신 안내 한 줄입니다(V123)', async () => {
  await render(card(unavailable));
  expect(buy()).toBeNull();
  for (const testID of ['ad-free.offer.price', 'offer-card-terms', 'offer-card-owned'])
    expect(has(testID)).toBe(false);
  expect(has('icon-sparkle-light')).toBe(true);
  expect(styleOf('ad-free.unavailable.body').marginTop).toBe(16);
  const note = screen.getByText(unavailableNote, HIDDEN);
  expect(flatStyle(note)).toMatchObject({ color: colors.textSecondary });
  expect(note.props).not.toHaveProperty('numberOfLines');
  expect(screen.getByLabelText(`${head}, ${unavailableNote}`)).toBeOnTheScreen();
});

test.each([
  ['available', offered('available')],
  ['purchasing', offered('purchasing')],
  ['offline', offered('offline')],
  ['active', active()],
  ['unavailable', unavailable],
])('%s: 구매 내역과 약관은 늘 누를 수 있습니다', async (_, props) => {
  await render(card(props));
  await fireEvent.press(screen.getByRole('button', { name: '구매 내역' }));
  await fireEvent.press(screen.getByRole('link', { name: common.legalNotice }));
  expect(onHistory).toHaveBeenCalledTimes(1);
  expect(onLegal).toHaveBeenCalledTimes(1);
});

test('약관은 48까지 눌리고, 줄이 늘면 넓히는 만큼이 줄어듭니다', async () => {
  await render(card(offered('available')));
  const legal = () => screen.getByTestId('ad-free.legal.notice');
  await fireEvent(legal(), 'layout', { nativeEvent: { layout: { height: 18 } } });
  expect(legal().props.hitSlop).toEqual({ top: 15, bottom: 15 });
  await fireEvent(legal(), 'layout', { nativeEvent: { layout: { height: 54 } } });
  expect(legal().props.hitSlop).toEqual({ top: 0, bottom: 0 });
});

test('불러오는 중: 아이콘, 주는 것 한 줄, 가격', async () => {
  await render(
    <DesignHarness>
      <OfferCardSkeleton />
    </DesignHarness>,
  );
  const bones = screen.getAllByTestId('skeleton-bone', HIDDEN).map(flatStyle);
  expect(bones).toMatchObject([{ width: 28, height: 28 }, { width: '60%' }, { width: '40%' }]);
});
