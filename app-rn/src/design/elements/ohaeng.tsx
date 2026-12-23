import { useState } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { Rect } from 'react-native-svg';

import { AppText } from '../text/app-text';
import { useTextScaler } from '../text/text-scale';
import { OHAENG_BORDER_WIDTH, ohaengColorsOf } from '../theme/ohaeng-colors';
import { useTheme } from '../theme/theme';
import { type ColorTokens, radii, space } from '../tokens/gen/tokens';

import { hiddenFromReader } from './hidden-from-reader';
import { Vector } from './vector';

import type { components } from '@/core/api/gen/schema';

type FiveElement = components['schemas']['FiveElement'];

/** 오행 칸 글자의 배율 상한. 칸이 더 커지면 원국 배치가 무너집니다. */
export const OHAENG_TEXT_SCALE_MAX = 1.3;

/** 오행 칸 크기(`ohaeng.cell` `sizes`). */
export const ohaengCellSizes = {
  /** 원국표 기둥 칸. 너비는 놓인 곳을 채웁니다. */
  pillar: { width: undefined, height: 66 },
  /** 대운과 세운 칸. 독음이 없습니다. */
  small: { width: 40, height: 40, hanja: 18 },
} as const;

/** 천간 칩의 한 변과 한자 크기(`stem.chip`). */
export const stemChipSize = { side: 22, hanja: 13 } as const;

/**
 * 오행 칸(`ohaeng.cell`): 천간이나 지지 한 글자. 이름은 칸이 놓인 표가 붙이므로 스크린리더에서는 뺍니다.
 */
export function OhaengCell({
  element,
  hanja,
  reading,
  size = 'pillar',
  maxWidth,
}: {
  element: FiveElement;
  hanja: string;
  /** 독음. `pillar`에만 그립니다. */
  reading?: string;
  size?: keyof typeof ohaengCellSizes;
  /** 글자가 커져도 넘지 않을 너비. 높이는 그대로 커집니다. */
  maxWidth?: number;
}) {
  const { colors } = useTheme();
  const box = useCellBox(size);
  const { fg } = ohaengColorsOf(colors, element);
  return (
    <View
      {...hiddenFromReader}
      testID="ohaeng-cell"
      style={[styles.cell, box, { maxWidth }, ohaengSurface(colors, element)]}
    >
      <AppText
        type="hanjaPillar"
        {...(size === 'small' && { size: ohaengCellSizes.small.hanja })}
        color={fg}
        scalesWithText={{ max: OHAENG_TEXT_SCALE_MAX }}
      >
        {hanja}
      </AppText>
      {size === 'pillar' && reading !== undefined && (
        <AppText
          type="captionSm"
          color={fg}
          scalesWithText={{ max: OHAENG_TEXT_SCALE_MAX }}
          style={styles.reading}
        >
          {reading}
        </AppText>
      )}
    </View>
  );
}

/** 값이 없는 칸(점선 테두리). 태어난 시간을 모를 때의 시주입니다. */
export function EmptyOhaengCell({ size = 'pillar' }: { size?: keyof typeof ohaengCellSizes }) {
  const { colors } = useTheme();
  const box = useCellBox(size);
  const [{ width, height }, setLayout] = useState({ width: 0, height: 0 });
  return (
    <View
      {...hiddenFromReader}
      testID="ohaeng-cell-empty"
      style={box}
      onLayout={({ nativeEvent }) => {
        setLayout(nativeEvent.layout);
      }}
    >
      {width > 0 && (
        <Vector width={width} height={height}>
          <Rect
            transform="translate(0.5 0.5)"
            width={width - 1}
            height={height - 1}
            rx={radii.sm - 0.5}
            fill="none"
            stroke={colors.line}
            strokeWidth={1}
            strokeDasharray="4 3"
          />
        </Vector>
      )}
    </View>
  );
}

/** 천간 한 글자 칩(`stem.chip`). 띠 표의 지장간 칸에만 씁니다. */
export function StemChip({ element, hanja }: { element: FiveElement; hanja: string }) {
  const { colors } = useTheme();
  return (
    <View
      {...hiddenFromReader}
      testID="stem-chip"
      style={[styles.cell, styles.stemChip, ohaengSurface(colors, element)]}
    >
      <AppText
        type="hanjaPillar"
        size={stemChipSize.hanja}
        color={ohaengColorsOf(colors, element).fg}
        scalesWithText={{ max: OHAENG_TEXT_SCALE_MAX }}
      >
        {hanja}
      </AppText>
    </View>
  );
}

/** 행운 색 칩과 두 색 시트 머리의 견본 지름. */
export const LUCKY_SWATCH_SIZE = 14;

/** 오행 견본 원(`ohaeng.swatch`). 테두리가 있어 흰 금 견본도 흰 바탕에 묻히지 않습니다. */
export function OhaengSwatch({ element, size }: { element: FiveElement; size: number }) {
  const { colors } = useTheme();
  return (
    <View
      testID="ohaeng-swatch"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1,
        borderColor: colors.swatchBorder,
        backgroundColor: ohaengColorsOf(colors, element).swatch,
      }}
    />
  );
}

/** 오행 바탕과, 금과 수의 안쪽 테두리(V98). */
function ohaengSurface(colors: ColorTokens, element: FiveElement): ViewStyle {
  const { bg, border } = ohaengColorsOf(colors, element);
  return {
    backgroundColor: bg,
    ...(border !== null && { borderWidth: OHAENG_BORDER_WIDTH, borderColor: border }),
  };
}

/** 칸은 글자가 커진 만큼만 늘어나고 상한에서 멈춥니다. */
function useCellBox(size: keyof typeof ohaengCellSizes): ViewStyle {
  const scale = useTextScaler({ max: OHAENG_TEXT_SCALE_MAX });
  // 원래 앱은 글자 10이 커지는 비율로 칸을 늘립니다.
  const grow = Math.max(1, scale(10) / 10);
  const { width, height } = ohaengCellSizes[size];
  return { width: width && width * grow, height: height * grow };
}

const styles = StyleSheet.create({
  cell: { alignItems: 'center', justifyContent: 'center', borderRadius: radii.sm },
  reading: { marginTop: space.s4 },
  stemChip: { width: stemChipSize.side, height: stemChipSize.side },
});
