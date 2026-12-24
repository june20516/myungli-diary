import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OfflineError } from '@/core/api/app-error';
import type { Messages } from '@/core/l10n/messages';
import { useMessages } from '@/core/l10n/messages-context';
import type { PurchaseOutcome, StoreProduct } from '@/core/platform/purchases';
import {
  OfferCard,
  type OfferCardProps,
  OfferCardSkeleton,
} from '@/design/components/action/offer-card';
import {
  type AsyncState,
  failedWithoutValue,
  ScreenState,
} from '@/design/components/feedback/screen-state';
import { useSubmit } from '@/design/components/feedback/use-submit';
import { space } from '@/design/tokens/gen/tokens';

/** 살 수 있는 상품. 없으면 null입니다. 연결하지 못해 받지 못했으면 `isOffline`입니다. */
interface Offer {
  readonly product: StoreProduct | null;
  readonly isOffline: boolean;
}

/**
 * 광고 제거(`ad-free`, A75, D53, D88). 이용 중이면 상품을 받지 못해도 끝나는 날을 보입니다. 오프라인이면 구매
 * 버튼만 꺼지고, 살 수 있는 상품이 없으면 안내 한 줄입니다(A126).
 */
export function AdFreeBody({
  product,
  until,
  isBuying,
  onBuy,
  onReload,
  onOpenHistory,
  onOpenLegal,
}: {
  product: AsyncState<StoreProduct | null>;
  /** 광고 제거 기간이 끝나는 날. 이용 중이 아니면 null입니다. */
  until: string | null;
  isBuying: boolean;
  onBuy: (productId: string) => Promise<PurchaseOutcome>;
  onReload: () => unknown;
  onOpenHistory: () => void;
  onOpenLegal: () => void;
}) {
  const messages = useMessages();
  const { bottom } = useSafeAreaInsets();
  const [justPurchased, setJustPurchased] = useState(false);
  const { submit } = useSubmit();

  const buy = (productId: string) =>
    submit(async () => {
      if ((await onBuy(productId)) === 'bought') setJustPurchased(true);
    });

  const card = (state: CardState) => (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.content, { paddingBottom: space.s24 + bottom }]}
    >
      <OfferCard
        {...state}
        head={messages.adFreeOfferHead}
        historyLabel={messages.adFreeHistoryCta}
        onHistory={onOpenHistory}
        legalNotice={messages.adFreeLegalNotice}
        onLegal={onOpenLegal}
      />
    </ScrollView>
  );

  if (until !== null) return card(ownedCard(messages, until, justPurchased));
  return (
    <ScreenState
      state={offerOf(product)}
      onRetry={onReload}
      isStale={({ isOffline }) => isOffline}
      skeleton={
        <View style={styles.content}>
          <OfferCardSkeleton />
        </View>
      }
      data={(offer) => card(offeredCard(messages, offer, { isBuying, buy }))}
    />
  );
}

/** 연결하지 못한 것은 오류 화면 대신, 상품 없이 구매 버튼이 꺼진 카드로 보입니다. */
function offerOf(product: AsyncState<StoreProduct | null>): AsyncState<Offer> {
  if (failedWithoutValue(product) && product.error instanceof OfflineError) {
    return { data: { product: null, isOffline: true }, error: null, isFetching: false };
  }
  const { data } = product;
  return { ...product, data: data === undefined ? undefined : { product: data, isOffline: false } };
}

/** 카드에서 상태에 따라 달라지는 값들. */
type CardState = OfferCardProps extends infer Props
  ? Props extends unknown
    ? Omit<Props, 'head' | 'historyLabel' | 'onHistory' | 'legalNotice' | 'onLegal'>
    : never
  : never;

const ownedCard = (messages: Messages, until: string, justPurchased: boolean): CardState => ({
  state: 'active',
  statusLabel: messages.purchaseStatusActive,
  remaining: messages.adFreeStatusRemaining({ date: until }),
  benefit: messages.adFreeStatusBenefit,
  justPurchased,
});

function offeredCard(
  messages: Messages,
  { product, isOffline }: Offer,
  { isBuying, buy }: { isBuying: boolean; buy: (productId: string) => Promise<void> },
): CardState {
  if (!product && !isOffline) {
    return { state: 'unavailable', unavailableNote: messages.adFreeUnavailableBody };
  }
  return {
    state: isOffline ? 'offline' : isBuying ? 'purchasing' : 'available',
    price: product?.priceLabel,
    period: messages.adFreeOfferPeriod,
    renewal: messages.adFreeOfferRenewal,
    buyLabel: messages.adFreeBuyCta,
    onBuy: () => {
      if (product) void buy(product.id);
    },
  };
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.s20, paddingTop: space.s8 },
});
