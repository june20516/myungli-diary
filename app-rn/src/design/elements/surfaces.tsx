import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useTheme } from '../theme/theme';
import { borders, space } from '../tokens/gen/tokens';

/**
 * 현재 강조 바탕(`highlight.current`, V93). 화면 바탕과 같은 회색 계열이라 흰 카드(`bg.sheet`) 위에서만 씁니다.
 */
export function HighlightCurrent({
  style,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View testID="highlight-current" style={[style, { backgroundColor: colors.highlightBg }]}>
      {children}
    </View>
  );
}

/**
 * 목록 구분선(`list.divider`, V58). 같은 묶음 안 줄 사이에만 긋습니다. `inset`은 카드 안 16이고, 묶음 카드 없이
 * 시트 본문에 바로 놓인 목록은 0입니다(V124).
 */
export function ListDivider({ inset = space.s16 }: { inset?: number }) {
  const { colors } = useTheme();
  return (
    <View
      testID="list-divider"
      style={{ height: borders.hairline, marginHorizontal: inset, backgroundColor: colors.line }}
    />
  );
}
