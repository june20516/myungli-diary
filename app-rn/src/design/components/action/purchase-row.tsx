import { Fragment, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { FilledIcon, iconSizeBeside } from '../../elements/app-icon';
import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { ListDivider } from '../../elements/surfaces';
import { AppText } from '../../text/app-text';
import { useLineMetrics } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';
import { SkeletonTextLines } from '../feedback/skeleton';

import { useMessages } from '@/core/l10n/messages-context';

/** 구매 줄의 치수(`purchase-row` `parts`). */
export const purchaseRow = {
  paddingX: space.s16,
  paddingY: space.s16,
  dividerInset: 0,
  status: {
    gap: space.s12,
    maxWidth: 100,
    active: { paddingX: 8, paddingY: 2, iconGap: space.s4, weight: '600' },
  },
  metaGap: space.s4,
  periodGap: space.s2,
  skeleton: { rows: 3, metaWidth: 0.6 },
} as const;

/** 구매 한 건에 보일 글. */
export interface Purchase {
  /** 상품 이름. 길면 줄을 바꿉니다. */
  readonly product: string;
  readonly status?: string | undefined;
  /** 사용 중인지. 상태를 채운 알약으로 그립니다. */
  readonly isActive?: boolean;
  /** 구매일. */
  readonly purchased: string;
  /** 사용 기간. */
  readonly period?: string | undefined;
}

/** 산 상품들을 담은 카드(`purchase-row`, D88 ②). 받은 순서대로 보이고 누를 수 없습니다. */
export const PurchaseRowGroup = ({ rows }: { rows: readonly Purchase[] }) => (
  <Group>
    {rows.map((row, index) => (
      <PurchaseRow key={index} {...row} />
    ))}
  </Group>
);

/** 불러오는 중: 상품 이름, 구매일, 사용 기간을 세 줄씩. */
export const PurchaseRowGroupSkeleton = () => {
  const { rows, metaWidth } = purchaseRow.skeleton;
  return (
    <Group isFilling>
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} testID="purchase-row" style={styles.row}>
          <SkeletonTextLines type="subtitle" width={1} index={row * 3} />
          <View style={styles.meta}>
            <SkeletonTextLines type="captionLg" width={metaWidth} index={row * 3 + 1} />
            <SkeletonTextLines type="captionLg" width={metaWidth} index={row * 3 + 2} />
          </View>
        </View>
      ))}
    </Group>
  );
};

/** 카드 바탕과, 줄 사이의 구분선. */
function Group({
  isFilling = false,
  children,
}: {
  isFilling?: boolean;
  children: readonly ReactNode[];
}) {
  const { colors } = useTheme();
  return (
    <View
      testID="purchase-rows"
      style={[styles.group, isFilling && styles.filling, { backgroundColor: colors.bgSheet }]}
    >
      {children.map((child, index) => (
        <Fragment key={index}>
          {index > 0 && <ListDivider inset={purchaseRow.dividerInset} />}
          {child}
        </Fragment>
      ))}
    </View>
  );
}

function PurchaseRow({ product, status, isActive = false, purchased, period }: Purchase) {
  const { colors } = useTheme();
  const { a11yListSeparator } = useMessages();
  const spoken = [product, status, purchased, period].filter((text) => text !== undefined);
  const metaLine = (text: string) => (
    <AppText type="captionLg" color={colors.textSecondary} style={styles.tabular}>
      {text}
    </AppText>
  );
  return (
    <View
      testID="purchase-row"
      accessible
      accessibilityLabel={spoken.join(a11yListSeparator)}
      style={styles.row}
    >
      <View {...hiddenFromReader}>
        <View style={styles.firstLine}>
          <AppText type="subtitle" style={styles.product}>
            {product}
          </AppText>
          {status !== undefined && <Status isActive={isActive}>{status}</Status>}
        </View>
        <View style={styles.meta}>
          {metaLine(purchased)}
          {period !== undefined && metaLine(period)}
        </View>
      </View>
    </View>
  );
}

/** 상태. 상품 이름의 첫 줄 가운데에 맞춥니다. 사용 중만 채운 알약입니다(V135). */
function Status({ isActive, children }: { isActive: boolean; children: string }) {
  const { colors, type } = useTheme();
  const { exactHeight } = useLineMetrics({ type: 'subtitle' });
  const { weight } = purchaseRow.status.active;
  return (
    <View testID="purchase-status" style={[styles.status, { minHeight: exactHeight }]}>
      {isActive ? (
        <View
          testID="purchase-status-active"
          style={[styles.pill, { backgroundColor: colors.actionPrimary }]}
        >
          <FilledIcon
            name="sealCheck"
            size={iconSizeBeside(type.labelMd.fontSize)}
            color={colors.actionOnPrimary}
            scalesWithText
          />
          <AppText
            type="labelMd"
            weight={weight}
            color={colors.actionOnPrimary}
            style={styles.pillLabel}
          >
            {children}
          </AppText>
        </View>
      ) : (
        <AppText type="labelMd" color={colors.textSecondary} style={styles.statusLabel}>
          {children}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { paddingHorizontal: purchaseRow.paddingX, borderRadius: radii.lg },
  filling: { flexGrow: 1 },
  row: { paddingVertical: purchaseRow.paddingY },
  firstLine: { flexDirection: 'row', alignItems: 'flex-start', gap: purchaseRow.status.gap },
  product: { flex: 1 },
  meta: { marginTop: purchaseRow.metaGap, gap: purchaseRow.periodGap },
  tabular: { fontVariant: ['tabular-nums'] },
  status: { justifyContent: 'center', maxWidth: purchaseRow.status.maxWidth },
  statusLabel: { textAlign: 'right' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: purchaseRow.status.active.iconGap,
    paddingHorizontal: purchaseRow.status.active.paddingX,
    paddingVertical: purchaseRow.status.active.paddingY,
    borderRadius: radii.full,
  },
  pillLabel: { flexShrink: 1 },
});
