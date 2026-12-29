import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppIcon } from '../../elements/app-icon';
import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { ReaderGroupName } from '../../elements/reader-group';
import { SkeletonBone } from '../../elements/skeleton-bone';
import { UnlockMarkRule, UnlockMarkTitle } from '../../elements/unlock-mark';
import { verticalHitSlop } from '../../interaction/hit-slop';
import { InkPressable } from '../../interaction/ink-pressable';
import { patterns } from '../../interaction/patterns';
import { UnlockGlint, UnlockGlintScope } from '../../interaction/unlock-glint';
import { AppText } from '../../text/app-text';
import { useLineMetrics } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';
import { iconSizes, radii, space } from '../../tokens/gen/tokens';
import { SeepOnChange } from '../feedback/seep-presence';
import { SkeletonCard, SkeletonTextLines } from '../feedback/skeleton';

import { PrimaryButton } from './primary-button';

import type { SlotId } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';

/** 상품 카드의 치수(`offer-card` `parts`). */
export const offerCard = {
  padding: space.s20,
  iconSize: iconSizes.s28,
  headGap: space.s12,
  priceGap: space.s16,
  terms: { gapAbove: space.s8, lineGap: space.s4, iconSize: iconSizes.s16, iconGap: space.s8 },
  owned: { gapAbove: space.s24, untilGap: space.s4, benefitGap: space.s4 },
  buyGap: space.s24,
  unavailableGap: space.s16,
  legalGap: space.s12,
  legalMinTarget: 48,
  skeleton: { headWidth: 0.6, priceWidth: 0.4 },
} as const;

/** 카드가 채우는 IA 슬롯. */
export const offerCardSlots = {
  head: 'ad-free.offer.head',
  price: 'ad-free.offer.price',
  period: 'ad-free.offer.period',
  remaining: 'ad-free.status.remaining',
  buy: 'ad-free.buy.cta',
  unavailable: 'ad-free.unavailable.body',
  history: 'ad-free.history.cta',
  legal: 'ad-free.legal.notice',
} as const satisfies Record<string, SlotId>;

/** 살 수 있는 상품. `purchasing`은 결제 처리 중이고, `offline`이면 구매 버튼이 꺼집니다. */
interface Offered {
  state: 'available' | 'purchasing' | 'offline';
  /** 스토어가 준 가격 그대로. 상품을 받지 못했으면 없습니다. */
  price?: string | undefined;
  /** 이용 기간. 가격이 없어도 보입니다. */
  period?: string | undefined;
  /** 자동으로 결제되지 않는다는 고지. */
  renewal?: string | undefined;
  buyLabel: string;
  onBuy: () => void;
}

/** 이용 중. 가격과 구매 버튼 자리에 끝나는 날과 혜택이 보입니다(V135). */
interface Owned {
  state: 'active';
  /** "사용 중". */
  statusLabel: string;
  /** 끝나는 날. */
  remaining?: string | undefined;
  /** 비면 그리지 않습니다. */
  benefit?: string | undefined;
  /** 이 화면에서 방금 샀는지. 주는 것 한 줄에 반짝임이 한 번 지나갑니다. */
  justPurchased?: boolean;
}

/** 살 수 있는 상품이 없음. 오류가 아니라 안내 한 줄만 둡니다(V123). */
interface Unavailable {
  state: 'unavailable';
  unavailableNote: string;
}

export type OfferCardProps = (Offered | Owned | Unavailable) & {
  /** 주는 것 한 줄. */
  head: string;
  historyLabel: string;
  onHistory: () => void;
  legalNotice: string;
  onLegal: () => void;
};

/**
 * 광고 제거권 카드(`offer-card`, D53, D54).
 *
 * 가격과 기간, 자동 결제가 없다는 고지는 늘 구매 버튼보다 위에 있습니다. 스크린리더는 카드의 글을 한 번에 읽고
 * 버튼은 따로 읽습니다.
 */
export function OfferCard(props: OfferCardProps) {
  const { head, historyLabel, onHistory, legalNotice, onLegal } = props;
  const { colors } = useTheme();
  const { a11yListSeparator } = useMessages();
  const isActive = props.state === 'active';
  return (
    <View testID="offer-card" style={[styles.card, { backgroundColor: colors.bgSheet }]}>
      <ReaderGroupName label={[head, ...spokenOf(props)].join(a11yListSeparator)} />
      <View {...hiddenFromReader}>
        <AppIcon name="sparkle" size={offerCard.iconSize} color={colors.actionPrimary} />
        <View testID={offerCardSlots.head} style={styles.head}>
          <Head glints={isActive && props.justPurchased === true}>{head}</Head>
        </View>
        {isOffered(props) && <Terms {...props} />}
        {props.state === 'unavailable' && (
          <View testID={offerCardSlots.unavailable} style={styles.unavailable}>
            <AppText type="bodyUi" color={colors.textSecondary}>
              {props.unavailableNote}
            </AppText>
          </View>
        )}
      </View>
      <SeepOnChange
        testID="offer-card-action"
        changeKey={isActive ? 'active' : 'offered'}
        style={styles.action}
      >
        <View testID="offer-card-seep-area" style={styles.seepArea}>
          {isActive && <OwnedMark {...props} />}
          {isOffered(props) && (
            <PrimaryButton
              label={props.buyLabel}
              loading={props.state === 'purchasing'}
              onPress={props.state === 'offline' ? undefined : props.onBuy}
              testID={offerCardSlots.buy}
            />
          )}
        </View>
      </SeepOnChange>
      <PrimaryButton
        label={historyLabel}
        variant="quiet"
        onPress={onHistory}
        testID={offerCardSlots.history}
      />
      <Legal onPress={onLegal}>{legalNotice}</Legal>
    </View>
  );
}

const isOffered = (props: OfferCardProps): props is OfferCardProps & Offered =>
  props.state !== 'active' && props.state !== 'unavailable';

/** 주는 것 한 줄 뒤에 이어 읽을, 지금 보이는 글. */
function spokenOf(props: OfferCardProps): string[] {
  const shown = isOffered(props)
    ? [props.price, props.period, props.renewal]
    : props.state === 'active'
      ? [props.statusLabel, props.remaining, props.benefit]
      : [props.unavailableNote];
  return shown.filter((text) => text !== undefined).filter((text) => text !== '');
}

/** 주는 것 한 줄. 방금 샀으면 이용 중 표시가 다 나타난 뒤 반짝임이 한 번 지나갑니다. */
function Head({ glints, children }: { glints: boolean; children: string }) {
  const text = <AppText type="subtitle">{children}</AppText>;
  if (!glints) return text;
  return (
    <UnlockGlintScope once firstDelay={patterns.appearSeep.duration}>
      <UnlockGlint>{text}</UnlockGlint>
    </UnlockGlintScope>
  );
}

/** 가격과, 확인 표시가 붙은 기간과 자동 결제 없음 줄. */
function Terms({ price, period, renewal }: Offered) {
  const hasPrice = price !== undefined;
  const hasLines = period !== undefined || renewal !== undefined;
  return (
    <>
      {hasPrice && (
        <View testID={offerCardSlots.price} style={styles.price}>
          <AppText type="title" style={styles.tabular}>
            {price}
          </AppText>
        </View>
      )}
      {hasLines && (
        // 가격이 없으면 가격 자리에서 시작합니다.
        <View testID="offer-card-terms" style={[styles.terms, !hasPrice && styles.price]}>
          {period !== undefined && (
            <View testID={offerCardSlots.period}>
              <TermLine>{period}</TermLine>
            </View>
          )}
          {renewal !== undefined && <TermLine>{renewal}</TermLine>}
        </View>
      )}
    </>
  );
}

/** 확인 표시와 글 한 줄. 글이 길면 표시는 첫 줄 가운데에 있습니다. */
function TermLine({ children }: { children: string }) {
  const { colors } = useTheme();
  const { exactHeight } = useLineMetrics({ type: 'bodyUi' });
  return (
    <View style={styles.termLine}>
      <View style={[styles.termIcon, { height: exactHeight }]}>
        <AppIcon
          name="check"
          size={offerCard.terms.iconSize}
          weight="regular"
          color={colors.actionPrimary}
        />
      </View>
      <AppText type="bodyUi" style={styles.termText}>
        {children}
      </AppText>
    </View>
  );
}

/** 이용 중 표시. 열린 근거와 같은 색의 글자와 세로선입니다. */
function OwnedMark({ statusLabel, remaining, benefit }: Owned) {
  const { colors } = useTheme();
  return (
    <View {...hiddenFromReader} testID="offer-card-owned">
      <UnlockMarkRule>
        <UnlockMarkTitle type="labelLg">{statusLabel}</UnlockMarkTitle>
        {remaining !== undefined && (
          <View testID={offerCardSlots.remaining} style={styles.until}>
            <AppText type="title" style={styles.tabular}>
              {remaining}
            </AppText>
          </View>
        )}
        {benefit !== undefined && benefit !== '' && (
          <AppText type="captionLg" color={colors.textSecondary} style={styles.benefit}>
            {benefit}
          </AppText>
        )}
      </UnlockMarkRule>
    </View>
  );
}

/** 약관 안내. 누르면 약관을 엽니다. */
function Legal({ onPress, children }: { onPress: () => void; children: string }) {
  const { colors } = useTheme();
  const { height: lineHeight } = useLineMetrics({ type: 'captionMd' });
  const [height, setHeight] = useState(lineHeight);
  return (
    <InkPressable
      accessibilityRole="link"
      accessibilityLabel={children}
      onPress={onPress}
      onLayout={({ nativeEvent }) => {
        setHeight(nativeEvent.layout.height);
      }}
      hitSlop={verticalHitSlop(height, offerCard.legalMinTarget)}
      inkColor={colors.textSecondary}
      borderRadius={radii.sm}
      testID={offerCardSlots.legal}
      style={styles.legal}
    >
      <AppText type="captionMd" color={colors.textSecondary}>
        {children}
      </AppText>
    </InkPressable>
  );
}

/** 불러오는 중: 아이콘, 주는 것 한 줄, 가격. */
export function OfferCardSkeleton({ index = 0 }: { index?: number }) {
  const { iconSize, padding, skeleton } = offerCard;
  const line = (width: number, type: 'subtitle' | 'title', order: number): ReactNode => (
    <SkeletonTextLines type={type} width={width} index={index + order} />
  );
  return (
    <SkeletonCard padding={padding}>
      <SkeletonBone width={iconSize} height={iconSize} borderRadius={radii.full} index={index} />
      <View style={styles.head}>{line(skeleton.headWidth, 'subtitle', 1)}</View>
      <View style={styles.price}>{line(skeleton.priceWidth, 'title', 2)}</View>
    </SkeletonCard>
  );
}

const styles = StyleSheet.create({
  card: { padding: offerCard.padding, borderRadius: radii.lg },
  head: { marginTop: offerCard.headGap },
  price: { marginTop: offerCard.priceGap },
  tabular: { fontVariant: ['tabular-nums'] },
  terms: { marginTop: offerCard.terms.gapAbove, gap: offerCard.terms.lineGap },
  termLine: { flexDirection: 'row', gap: offerCard.terms.iconGap },
  termIcon: { justifyContent: 'center' },
  termText: { flex: 1 },
  unavailable: { marginTop: offerCard.unavailableGap },
  // 이용 중 표시와 구매 버튼이 같은 자리에서 바뀝니다.
  // Android는 흐리는 동안 자리 밖을 자르므로, 왼쪽 밖의 세로선까지 품게 카드 폭으로 넓힙니다.
  action: { marginTop: offerCard.buyGap, marginHorizontal: -offerCard.padding },
  seepArea: { paddingHorizontal: offerCard.padding },
  until: { marginTop: offerCard.owned.untilGap },
  benefit: { marginTop: offerCard.owned.benefitGap },
  legal: { marginTop: offerCard.legalGap },
});
