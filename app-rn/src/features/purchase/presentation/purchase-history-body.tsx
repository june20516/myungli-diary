import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { purchaseProductName, purchaseStatusLabel } from '../model/purchase-labels';

import type { components } from '@/core/api/gen/schema';
import { partsOfDate } from '@/core/clock/calendar-date';
import { dateIn } from '@/core/clock/timezone';
import { formatDate } from '@/core/l10n/date-format';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import type { StoreProduct } from '@/core/platform/purchases';
import { PrimaryButton } from '@/design/components/action/primary-button';
import {
  type Purchase as PurchaseRow,
  PurchaseRowGroup,
  PurchaseRowGroupSkeleton,
} from '@/design/components/action/purchase-row';
import { EmptyState } from '@/design/components/feedback/empty-state';
import { type AsyncState, ScreenState } from '@/design/components/feedback/screen-state';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

type Purchase = components['schemas']['Purchase'];

export interface PurchaseHistory {
  /** 최근 구매가 먼저인 server의 순서입니다. */
  readonly list: readonly Purchase[];
  readonly products: {
    readonly adFreeProductIds: ReadonlySet<string>;
    readonly storeProducts: readonly StoreProduct[];
  };
}

/** 구매 내역(`purchase-history`, A76, D88). 목록이 있든 비었든 아래에 결제가 보이지 않을 때의 안내가 있습니다. */
export function PurchaseHistoryBody({
  history,
  timezone,
  onReload,
  onOpenContact,
}: {
  history: AsyncState<PurchaseHistory>;
  /** 구매한 날을 보일 시간대. 프로필이 아니라 기기의 것입니다. */
  timezone: string;
  onReload: () => unknown;
  onOpenContact: () => void;
}) {
  const { bottom } = useSafeAreaInsets();
  const rowOf = usePurchaseRow(timezone);
  const contentStyle = [styles.content, { paddingBottom: space.s24 + bottom }];
  return (
    <ScreenState
      state={history}
      onRetry={onReload}
      skeleton={
        <View style={[styles.content, styles.fill]}>
          <PurchaseRowGroupSkeleton />
        </View>
      }
      fillsSkeleton
      isEmpty={({ list }) => list.length === 0}
      empty={<Empty {...{ onOpenContact, bottom }} />}
      data={({ list, products }) => (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={contentStyle}>
          <PurchaseRowGroup rows={list.map((purchase) => rowOf(purchase, products))} />
          <MissingNotice onOpenContact={onOpenContact} />
        </ScrollView>
      )}
    />
  );
}

function usePurchaseRow(timezone: string) {
  const messages = useMessages();
  const language = useLanguage();
  const dateText = (instant: string) =>
    formatDate(language, 'yMd', partsOfDate(dateIn(new Date(instant), timezone)));
  return (
    { productId, status, purchasedAt, period }: Purchase,
    products: PurchaseHistory['products'],
  ): PurchaseRow => ({
    product: purchaseProductName(messages, productId, products),
    status: purchaseStatusLabel(messages, status) ?? undefined,
    isActive: status === 'active',
    purchased: messages.purchaseMetaPurchased({ date: dateText(purchasedAt) }),
    period:
      period &&
      messages.purchaseMetaPeriod({
        start: dateText(period.startsAt),
        end: dateText(period.endsAt),
      }),
  });
}

/** 산 것이 없을 때. 문장과 안내를 한 묶음으로, 남는 높이의 40%를 위에 두고 놓습니다. */
function Empty({ onOpenContact, bottom }: { onOpenContact: () => void; bottom: number }) {
  const { purchaseHistoryEmptyBody } = useMessages();
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.emptyPage}>
      <View style={styles.above} />
      <View style={[styles.empty, { paddingBottom: space.s24 + bottom }]}>
        <EmptyState
          isInline
          icon="receipt"
          body={purchaseHistoryEmptyBody}
          testID="purchase-history.empty.body"
        />
        <View style={styles.emptyNotice}>
          <MissingNotice isCentered onOpenContact={onOpenContact} />
        </View>
      </View>
      <View style={styles.below} />
    </ScrollView>
  );
}

/** 결제한 상품이 보이지 않을 때의 안내와 문의하기(D89 ④, V128). */
function MissingNotice({
  isCentered = false,
  onOpenContact,
}: {
  /** 빈 상태의 문장처럼 가운데에 맞출지. */
  isCentered?: boolean;
  onOpenContact: () => void;
}) {
  const { purchaseHistoryMissingNotice, settingsContactLabel } = useMessages();
  const { colors } = useTheme();
  return (
    <View style={styles.notice}>
      <AppText
        testID="purchase-history.missing.notice"
        type="captionMd"
        color={colors.textSecondary}
        style={isCentered && styles.centered}
      >
        {purchaseHistoryMissingNotice}
      </AppText>
      <PrimaryButton
        testID="purchase-history.contact"
        variant="quiet"
        label={settingsContactLabel}
        onPress={onOpenContact}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.s20, paddingTop: space.s12 },
  fill: { flexGrow: 1 },
  emptyPage: { flexGrow: 1 },
  above: { flexGrow: 2 },
  below: { flexGrow: 3 },
  empty: { paddingTop: space.s12 },
  emptyNotice: { paddingHorizontal: space.s20 },
  notice: { paddingTop: space.s16, gap: space.s8 },
  centered: { textAlign: 'center' },
});
