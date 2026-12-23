import { type DimensionValue, View } from 'react-native';

import { useTheme } from '../theme/theme';

import { Breathing } from './breathing';
import { hiddenFromReader } from './hidden-from-reader';

/** 글줄 한 줄 자리의 높이. */
export const SKELETON_LINE_HEIGHT = 12;

/** skeleton 자리 하나(`skeleton.bone`). 실제 요소와 같은 크기와 반경으로 두고 먹 숨쉬기로 깜빡입니다. */
export function SkeletonBone({
  width,
  height = SKELETON_LINE_HEIGHT,
  borderRadius = 0,
  index = 0,
  isStill = false,
}: {
  /** 없으면 부모가 주는 만큼입니다. */
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
  index?: number;
  /** 받지 못해 남은 자리는 숨 쉬지 않습니다. */
  isStill?: boolean;
}) {
  const { colors } = useTheme();
  const bone = { flex: 1, borderRadius, backgroundColor: colors.skeletonBone };
  return (
    <View {...hiddenFromReader} testID="skeleton-bone" style={{ width, height }}>
      {isStill ? <View style={bone} /> : <Breathing index={index} style={bone} />}
    </View>
  );
}
