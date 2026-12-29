import { type ComponentProps, Fragment, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppIcon, iconSizeBeside } from '../../elements/app-icon';
import { LUCKY_SWATCH_SIZE, OhaengSwatch } from '../../elements/ohaeng';
import { openRing, type SheetPress, useSheetOpen } from '../../elements/open-ring';
import { type TimeOfDay, TimeOfDayIcon } from '../../elements/time-of-day-icon';
import { MIN_TARGET, verticalHitSlop } from '../../interaction/hit-slop';
import { InkPressable } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';
import { SkeletonChip } from '../feedback/skeleton';

import type { components } from '@/core/api/gen/schema';
import { useMessages } from '@/core/l10n/messages-context';

type FiveElement = components['schemas']['FiveElement'];

/** 행운 칩의 치수(`lucky-card` `parts`). 높이는 최소값입니다. */
export const luckyChip = {
  height: 34,
  paddingX: space.s12,
  gap: space.s4,
  border: 1,
  rowGap: space.s8,
  pairDivider: { width: 1, height: 18 },
  skeletonWidths: [72, 56, 64],
} as const;

/**
 * 칩 줄이 위아래로 차지하는, 칩의 누르는 자리만큼의 여유. 쓰는 화면이 줄 위아래 간격에서 그만큼 뺍니다.
 */
export const LUCKY_ROW_INSET = verticalHitSlop(luckyChip.height).top;

interface LuckyColor {
  readonly element: FiveElement;
  /** 색 이름. */
  readonly value: string;
}

/** 행운 항목 하나. */
export type LuckyItem = {
  /** 항목 이름. 값 앞에 읽습니다. */
  readonly name: string;
  readonly value: string;
} & (
  | {
      readonly variant: 'color';
      readonly element: FiveElement;
      /** 색이 둘인 날(D119)의 둘째 색. 칩이 두 칸이 됩니다. */
      readonly second?: LuckyColor | undefined;
    }
  | { readonly variant: 'direction' | 'number' }
  | { readonly variant: 'time'; readonly period: 'day' }
  /** `word`는 시각 앞에 붙는 "새벽"이나 "오늘 밤"입니다(V116). */
  | { readonly variant: 'time'; readonly period: 'night'; readonly word?: string | undefined }
);

/** 행운 칩 하나(`lucky-card` `chip`). `onPress`가 없으면 누를 수 없는 표시입니다. */
export function LuckyChip({ item, onPress }: { item: LuckyItem; onPress?: SheetPress }) {
  const { isOpen, press } = useSheetOpen(onPress);
  if (item.variant === 'color' && item.second) {
    return <PairChip name={item.name} colors={[item, item.second]} isOpen={isOpen} press={press} />;
  }
  const word = 'word' in item ? item.word : undefined;
  const content = (
    <>
      <Lead item={item} />
      {word !== undefined && <AppText type="labelMd">{word}</AppText>}
      <AppText type="labelMd" style={[styles.value, item.variant === 'time' && styles.timeValue]}>
        {item.value}
      </AppText>
    </>
  );
  return (
    <ChipSurface isOpen={isOpen}>
      <ChipTarget
        label={`${item.name}, ${word === undefined ? '' : `${word} `}${item.value}`}
        press={press}
        borderRadius={radii.full}
      >
        {content}
      </ChipTarget>
    </ChipSurface>
  );
}

/** 두 색을 세로선으로 나눈 알약(`color.parts.pair`, V114). 어느 칸을 눌러도 같은 시트가 열립니다. */
function PairChip({
  name,
  colors: pair,
  isOpen,
  press,
}: {
  name: string;
  colors: readonly LuckyColor[];
  isOpen: boolean;
  press: (() => void) | undefined;
}) {
  const { colors } = useTheme();
  const { todayLuckyPairPosition } = useMessages();
  return (
    <ChipSurface isOpen={isOpen}>
      {pair.map(({ element, value }, index) => {
        const position = todayLuckyPairPosition({ index: index + 1, total: pair.length });
        return (
          <Fragment key={element}>
            {index > 0 && (
              <View
                testID="lucky-pair-divider"
                style={[styles.divider, { backgroundColor: colors.line }]}
              />
            )}
            <ChipTarget
              label={`${name}, ${value}, ${position}`}
              press={press}
              borderRadius={index === 0 ? styles.firstHalf : styles.secondHalf}
            >
              <OhaengSwatch element={element} size={LUCKY_SWATCH_SIZE} />
              <AppText type="labelMd" style={styles.value}>
                {value}
              </AppText>
            </ChipTarget>
          </Fragment>
        );
      })}
    </ChipSurface>
  );
}

/** 알약 바탕과 테두리. 테두리는 위에 겹쳐 칩의 크기를 바꾸지 않습니다. */
function ChipSurface({ isOpen, children }: { isOpen: boolean; children: ReactNode }) {
  const { colors } = useTheme();
  const border = isOpen
    ? openRing(colors)
    : { borderWidth: luckyChip.border, borderColor: colors.line };
  return (
    <View testID="lucky-chip" style={[styles.surface, { backgroundColor: colors.bgSheet }]}>
      {children}
      <View testID="lucky-chip-border" pointerEvents="none" style={[styles.border, border]} />
    </View>
  );
}

/** 칩 안의 누르는 자리. 한 색 칩은 전체이고 두 색 칩은 칸마다입니다. */
function ChipTarget({
  label,
  press,
  borderRadius,
  children,
}: {
  label: string;
  press: (() => void) | undefined;
  borderRadius: NonNullable<ComponentProps<typeof InkPressable>['borderRadius']>;
  children: ReactNode;
}) {
  if (!press) {
    return (
      <View accessible accessibilityLabel={label} style={styles.target}>
        {children}
      </View>
    );
  }
  return (
    <InkPressable
      accessibilityLabel={label}
      onPress={press}
      hitSlop={verticalHitSlop(luckyChip.height)}
      borderRadius={borderRadius}
      style={styles.target}
    >
      {children}
    </InkPressable>
  );
}

/** 칩 앞의 표시. */
function Lead({ item }: { item: LuckyItem }) {
  const { colors, type } = useTheme();
  switch (item.variant) {
    case 'color':
      return <OhaengSwatch element={item.element} size={LUCKY_SWATCH_SIZE} />;
    case 'time':
      return <TimeOfDayIcon period={item.period} scalesWithText />;
    case 'direction':
    case 'number':
      return (
        <AppIcon
          name={item.variant === 'direction' ? 'compass' : 'hash'}
          size={iconSizeBeside(type.labelMd.fontSize)}
          weight="regular"
          color={colors.textSecondary}
          scalesWithText
        />
      );
  }
}

/** 행운 칩 줄(`lucky-card`). 폭이 모자라면 칩을 끊지 않고 다음 줄로 넘깁니다. */
export const LuckyCardRow = <Item extends LuckyItem>({
  items,
  onOpen,
}: {
  items: readonly Item[];
  /** 그 항목의 설명 시트를 엽니다. 없으면 누를 수 없는 표시입니다. */
  onOpen?: (item: Item) => ReturnType<SheetPress>;
}) => (
  <View testID="lucky-row" style={[styles.row, styles.rowInset]}>
    {items.map((item) => (
      <LuckyChip key={keyOf(item)} item={item} {...(onOpen && { onPress: () => onOpen(item) })} />
    ))}
  </View>
);

const keyOf = (item: LuckyItem): string =>
  item.variant === 'time' ? `time-${item.period satisfies TimeOfDay}` : item.variant;

/** 불러오는 중 칩 줄. 칩을 하나만 보이는 화면은 `count`를 줍니다. */
export const LuckyCardSkeleton = ({
  count = luckyChip.skeletonWidths.length,
  index = 0,
}: {
  count?: number;
  index?: number;
}) => (
  <View style={styles.row}>
    {luckyChip.skeletonWidths.slice(0, count).map((width, order) => (
      <SkeletonChip key={width} width={width} height={luckyChip.height} index={index + order} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: luckyChip.rowGap },
  rowInset: { paddingVertical: LUCKY_ROW_INSET },
  surface: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
    borderRadius: radii.full,
  },
  border: { ...StyleSheet.absoluteFill, borderRadius: radii.full },
  target: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 1,
    minWidth: MIN_TARGET,
    minHeight: luckyChip.height,
    paddingHorizontal: luckyChip.paddingX,
    gap: luckyChip.gap,
  },
  value: { flexShrink: 1 },
  timeValue: { fontVariant: ['tabular-nums'] },
  divider: luckyChip.pairDivider,
  firstHalf: { borderStartStartRadius: radii.full, borderEndStartRadius: radii.full },
  secondHalf: { borderStartEndRadius: radii.full, borderEndEndRadius: radii.full },
});
