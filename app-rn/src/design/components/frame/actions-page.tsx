import { type ReactNode, useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { InputScrollView } from '../../elements/input-scroll-view';
import { useTheme } from '../../theme/theme';
import { space } from '../../tokens/gen/tokens';
import { ToastAnchor } from '../feedback/toast-anchor';

/** 입력 화면 바닥의 버튼 자리의 여백. */
export const actionsPage = {
  paddingX: space.s20,
  actionsTop: space.s8,
  /** 맨 아래 버튼과 아래 안전 영역(키보드가 열리면 키보드) 사이(V106). */
  bottomGap: space.s16,
} as const;

/**
 * 입력 칸이 있는 화면의 본문. 버튼은 화면 바닥이나 키보드 위에 붙고 나머지는 스크롤됩니다. 아래 안전 영역을 스스로
 * 비웁니다.
 */
export function ActionsPage({
  actions,
  actionsGap,
  contentStyle,
  children,
}: {
  /** 바닥의 버튼들. 토스트는 이 위에 뜹니다. */
  actions?: ReactNode;
  /** 버튼 사이의 거리. */
  actionsGap: number;
  /** 스크롤되는 내용의 여백. 옆 여백은 이미 있습니다. */
  contentStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const { bottom: safeBottom } = useSafeAreaInsets();
  const [actionsHeight, setActionsHeight] = useState(0);
  const hasActions = Boolean(actions);
  const paddingBottom = actionsPage.bottomGap + safeBottom;
  return (
    <View style={styles.fill}>
      <View style={styles.fill}>
        <InputScrollView
          footerHeight={hasActions ? actionsHeight - safeBottom : 0}
          keyboardOverlapOffset={safeBottom}
          contentContainerStyle={[styles.content, contentStyle, !hasActions && { paddingBottom }]}
        >
          {children}
        </InputScrollView>
      </View>
      {hasActions && (
        <KeyboardStickyView offset={{ opened: safeBottom }}>
          <View
            testID="page-actions"
            onLayout={({ nativeEvent }) => {
              setActionsHeight(nativeEvent.layout.height);
            }}
            // 키보드가 열리면 스크롤되는 내용 위에 놓이므로 바탕을 채웁니다.
            style={[styles.actions, { paddingBottom, backgroundColor: colors.bgBase }]}
          >
            <ToastAnchor style={{ gap: actionsGap }}>{actions}</ToastAnchor>
          </View>
        </KeyboardStickyView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: actionsPage.paddingX, paddingBottom: space.s24 },
  actions: { paddingHorizontal: actionsPage.paddingX, paddingTop: actionsPage.actionsTop },
});
