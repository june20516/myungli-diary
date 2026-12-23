import { StyleSheet, View } from 'react-native';

import { OhaengSwatch } from '../../elements/ohaeng';
import { SkeletonBone } from '../../elements/skeleton-bone';
import { AppText } from '../../text/app-text';
import { ohaengColorsOf } from '../../theme/ohaeng-colors';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';
import { SkeletonTextLines } from '../feedback/skeleton';

import type { components } from '@/core/api/gen/schema';

type FiveElement = components['schemas']['FiveElement'];

/** 오행 분포의 치수(`ohaeng-bar` `parts`). */
export const ohaengBar = {
  height: 10,
  segmentGap: 2,
  segmentBorder: 1,
  legendGap: space.s12,
  swatchSize: 12,
  zeroOpacity: 0.35,
} as const;

/** 막대와 범례의 순서. */
export const ohaengOrder: readonly FiveElement[] = ['wood', 'fire', 'earth', 'metal', 'water'];

export interface OhaengShare {
  readonly name: string;
  /** 막대 칸의 길이를 정하는 값. */
  readonly value: number;
  /** 범례에 보이는 값. */
  readonly count: string;
}

/** 오행 분포(`ohaeng-bar`): 비례 막대와 범례. 값이 0인 오행은 막대에 칸이 없고 범례가 흐립니다. */
export function OhaengBar({
  shares,
  spoken,
}: {
  shares: Readonly<Record<FiveElement, OhaengShare>>;
  /** 그림 하나로 읽는 글. */
  spoken: string;
}) {
  const { colors } = useTheme();
  const filled = ohaengOrder.filter((element) => shares[element].value > 0);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={spoken} style={styles.box}>
      <View style={styles.bar}>
        {filled.map((element, index) => {
          const ends = [index === 0 && styles.first, index === filled.length - 1 && styles.last];
          return (
            <View
              key={element}
              testID={`ohaeng-segment-${element}`}
              style={[
                styles.segment,
                {
                  flexGrow: Math.max(1, Math.round(shares[element].value * 100)),
                  backgroundColor: ohaengColorsOf(colors, element).swatch,
                },
                ends,
              ]}
            >
              {/* 칸에 테두리를 주면 그 굵기를 뺀 나머지만 비율대로 나뉩니다. */}
              <View
                testID="ohaeng-border"
                style={[styles.segmentBorder, { borderColor: colors.swatchBorder }, ends]}
              />
            </View>
          );
        })}
      </View>
      <View style={styles.legend}>
        {ohaengOrder.map((element) => (
          <Legend key={element} element={element} {...shares[element]} />
        ))}
      </View>
    </View>
  );
}

function Legend({ element, name, value, count }: OhaengShare & { element: FiveElement }) {
  const { colors } = useTheme();
  const isZero = value <= 0;
  return (
    <View style={styles.legendItem}>
      <View
        testID={`ohaeng-legend-${element}`}
        style={[styles.swatch, isZero && { opacity: ohaengBar.zeroOpacity }]}
      >
        <OhaengSwatch element={element} size={ohaengBar.swatchSize} />
      </View>
      <AppText type="captionMd">{name}</AppText>
      <AppText type="numericTable" color={isZero ? colors.textSecondary : colors.textPrimary}>
        {count}
      </AppText>
    </View>
  );
}

/** 불러오는 중: 막대와 범례 한 줄. */
export const OhaengBarSkeleton = ({ index = 0 }: { index?: number }) => (
  <View style={styles.box}>
    <SkeletonBone height={ohaengBar.height} borderRadius={radii.full} index={index} />
    <SkeletonTextLines type="captionMd" index={index + 1} />
  </View>
);

const END_RADIUS = ohaengBar.height / 2;

const styles = StyleSheet.create({
  box: { gap: ohaengBar.legendGap },
  bar: { flexDirection: 'row', height: ohaengBar.height, gap: ohaengBar.segmentGap },
  segment: { flexBasis: 0 },
  segmentBorder: { ...StyleSheet.absoluteFill, borderWidth: ohaengBar.segmentBorder },
  // 막대 전체가 알약이 되게 양 끝만 둥글립니다.
  first: { borderStartStartRadius: END_RADIUS, borderEndStartRadius: END_RADIUS },
  last: { borderStartEndRadius: END_RADIUS, borderEndEndRadius: END_RADIUS },
  legend: { flexDirection: 'row' },
  legendItem: { flex: 1, alignItems: 'center' },
  swatch: { marginBottom: space.s4 },
});
