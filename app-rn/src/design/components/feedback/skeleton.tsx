import { type ReactNode, useEffect, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { SkeletonBone } from '../../elements/skeleton-bone';
import { type LineStyle, useLineMetrics } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';
import { radii } from '../../tokens/gen/tokens';

import { useMessages } from '@/core/l10n/messages-context';

/** 보이기 전에 기다리는 시간. 이보다 빨리 끝나는 불러오기에는 skeleton이 나오지 않습니다. */
export const SKELETON_DELAY = 300;

/** 글줄 뼈의 비율: 줄 높이에 대한 뼈 높이, 마지막 줄의 폭. */
export const textLineRatios = { height: 0.6, lastLineWidth: 0.6 } as const;

/** skeleton을 보일 때인지. 불러오기가 시작되고 `delay`가 지나야 참입니다. */
export function useSkeletonVisible(isLoading: boolean, delay = SKELETON_DELAY): boolean {
  const [hasWaited, setHasWaited] = useState(false);
  if (!isLoading && hasWaited) setHasWaited(false);
  useEffect(() => {
    if (!isLoading) return;
    const timer = setTimeout(() => {
      setHasWaited(true);
    }, delay);
    return () => {
      clearTimeout(timer);
    };
  }, [isLoading, delay]);
  return isLoading && (hasWaited || delay === 0);
}

/**
 * 불러오는 중 자리(`skeleton`). 스피너 대신 뼈가 숨 쉽니다.
 *
 * 자식은 그 자리 컴포넌트들의 뼈를 실제 배치대로 놓은 것입니다(V66). 여백 없이 글줄만 쌓지 않습니다(F-011).
 */
export function SkeletonBlock({
  delay = SKELETON_DELAY,
  reservesSpace = false,
  testID,
  style,
  children,
}: {
  delay?: number;
  /**
   * 기다리는 동안에도 자리를 비워 둡니다. 스크롤 끝 섹션처럼 자리가 0에서 자라면 스크롤 위치가 어긋나는 곳에서
   * 씁니다(#936).
   */
  reservesSpace?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { skeletonLabel } = useMessages();
  const isVisible = useSkeletonVisible(true, delay);
  if (!isVisible) {
    return reservesSpace ? (
      <View {...hiddenFromReader} testID={testID} style={{ opacity: 0 }}>
        {children}
      </View>
    ) : null;
  }
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={skeletonLabel}
      style={style}
    >
      {children}
    </View>
  );
}

/** 글줄 뼈. 실제 올 글자의 줄 높이마다 그 60% 높이로 줄 가운데에 둡니다. 글자 토큰은 실제 올 글자와 같게 줍니다. 기기 글자 배율을 따릅니다. */
export function SkeletonTextLines({
  lines = 1,
  type = 'bodyUi',
  size,
  width,
  index = 0,
}: Partial<LineStyle> & {
  lines?: number;
  /** 모든 줄의 폭 비율(0~1). 없으면 마지막 줄만 60%이고 나머지는 꽉 찹니다. */
  width?: number;
  /** 첫 줄의 숨쉬기 순서. */
  index?: number;
}) {
  const { height: lineHeight } = useLineMetrics({ type, size });
  const height = lineHeight * textLineRatios.height;
  const widthOf = (line: number) =>
    width ?? (line === lines - 1 ? textLineRatios.lastLineWidth : 1);
  return (
    <View>
      {Array.from({ length: lines }, (_, line) => (
        <View key={line} style={{ height: lineHeight, justifyContent: 'center' }}>
          <SkeletonBone
            width={`${String(widthOf(line) * 100)}%` as const}
            height={height}
            borderRadius={radii.xs}
            index={index + line}
          />
        </View>
      ))}
    </View>
  );
}

/** 칩 뼈. 크기는 실제 칩과 같게 줍니다. */
export const SkeletonChip = ({
  width,
  height,
  index = 0,
}: {
  width: number;
  height: number;
  index?: number;
}) => <SkeletonBone width={width} height={height} borderRadius={radii.full} index={index} />;

/** 카드 뼈. 안쪽 여백은 실제 카드와 같게 줍니다. 카드 자체는 숨 쉬지 않습니다. */
export function SkeletonCard({
  padding,
  paddingVertical = padding,
  children,
}: {
  padding: number;
  paddingVertical?: number;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View
      testID="skeleton-card"
      style={{ padding, paddingVertical, borderRadius: radii.lg, backgroundColor: colors.bgSheet }}
    >
      {children}
    </View>
  );
}
