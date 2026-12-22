import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '../theme/theme';
import type { ColorTokens } from '../tokens/gen/tokens';

export type SealVariant = 'fill' | 'soft' | 'outline';

/** 도장 영역의 한 변(`seal.sizes`). */
export const sealSizes = {
  /** 달력 칸. */
  cell: 26,
  /** 탭 바, 반응 버튼, 일기 목록 날짜. */
  row: 34,
  /** 질문 카드. */
  card: 52,
  /** 일기 종이. */
  paper: 64,
} as const;

/** 낙관 모양(`seal`): 20 단위 격자의 경로, 기울기(도), 테두리 굵기. */
export const sealShape = {
  path: 'M1.2 1.5 q8.8 -1.3 17.6 0 q1.2 8.5 0 17 q-8.8 1.3 -17.6 0 q-1.2 -8.5 0 -17 z',
  grid: 20,
  tilt: -8,
  outlineWidth: 1.6,
} as const;

/** 도장 안 내용의 색. 채운 도장에서 날짜는 새기고 아이콘은 얹습니다. */
export const sealContentColors = (
  colors: ColorTokens,
  variant: SealVariant,
): { text: string; icon: string } =>
  variant === 'fill'
    ? { text: colors.sealKnock, icon: colors.actionOnPrimary }
    : { text: colors.textPrimary, icon: colors.textPrimary };

/** 도장 안 글자의 배율 상한. 글자를 키워도 줄 높이가 도장 영역을 넘지 않습니다. */
export const sealFontScaleMax = (size: keyof typeof sealSizes, lineHeight: number): number =>
  Math.max(1, sealSizes[size] / lineHeight);

/** 낙관 도장(`seal`). 도장 모양만 -8도 기울고 안의 내용은 바로 서서 가운데에 놓입니다. */
export function Seal({
  size,
  variant = 'fill',
  children,
}: {
  size: keyof typeof sealSizes;
  variant?: SealVariant;
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  const side = sealSizes[size];
  return (
    <View testID={`seal-${variant}`} style={[styles.box, { width: side, height: side }]}>
      <View
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ rotate: `${String(sealShape.tilt)}deg` }] },
        ]}
      >
        <SealShape
          side={side}
          color={variant === 'soft' ? colors.sealSoft : colors.sealFill}
          outline={variant === 'outline'}
        />
      </View>
      {children}
    </View>
  );
}

function SealShape({ side, color, outline }: { side: number; color: string; outline: boolean }) {
  return (
    // 기울이면 모서리가, 테두리면 선의 절반이 영역 밖으로 나갑니다.
    <Svg
      width={side}
      height={side}
      viewBox={`0 0 ${String(sealShape.grid)} ${String(sealShape.grid)}`}
      style={styles.shape}
    >
      <Path
        d={sealShape.path}
        fill={outline ? 'none' : color}
        stroke={outline ? color : 'none'}
        strokeWidth={(sealShape.outlineWidth * sealShape.grid) / side}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  shape: { overflow: 'visible' },
});
