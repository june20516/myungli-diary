import type { ReactNode } from 'react';
import { ScrollView, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';
import { ToastAnchor } from '../feedback/toast-anchor';

/** 안내 글 화면의 여백(`frame.md` "안내 글 본문", V34). */
export const prosePage = {
  paddingX: space.s20,
  paddingTop: space.s24,
  paddingBottom: space.s32,
  paragraphGap: space.s20,
} as const;

/** 안내형 화면의 여백. `bottomGap`은 맨 아래 버튼과 아래 안전 영역 사이입니다(V106). */
export const onboardingPage = {
  paddingX: space.s20,
  actionsGap: space.s32,
  bottomGap: space.s16,
} as const;

/** 구역 내용을 담는 흰 카드(V78). */
export function SectionCard({
  style,
  children,
}: {
  /** 안쪽 여백을 바꿀 때 줍니다. */
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return <View style={[styles.card, { backgroundColor: colors.bgSheet }, style]}>{children}</View>;
}

/** 안내 글 화면(계산 기준 등)의 본문. 문단을 쌓고 전체가 스크롤됩니다. */
export const ProsePageBody = ({ children }: { children: ReactNode }) => (
  <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.prose}>
    {children}
  </ScrollView>
);

/**
 * 안내형 화면의 골격. 화면이 넉넉하면 버튼이 바닥에 붙고, 모자라면 본문 뒤에 이어져 전체가 스크롤됩니다. 아래 안전
 * 영역은 스스로 비웁니다.
 */
export function OnboardingPageLayout({
  isTopAligned = false,
  actions,
  children,
}: {
  /** 본문을 가운데 대신 위에 붙입니다. 제목 자리가 단계마다 같아야 하는 화면이 씁니다. */
  isTopAligned?: boolean;
  /** 바닥의 버튼. 토스트는 이 위에 뜹니다. */
  actions: ReactNode;
  children: ReactNode;
}) {
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      style={{ marginBottom: bottom }}
      contentContainerStyle={styles.onboarding}
    >
      {!isTopAligned && <View style={styles.spacer} />}
      {children}
      <View style={styles.actionsGap} />
      <ToastAnchor>{actions}</ToastAnchor>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.s16, borderRadius: radii.lg },
  prose: {
    gap: prosePage.paragraphGap,
    paddingHorizontal: prosePage.paddingX,
    paddingTop: prosePage.paddingTop,
    paddingBottom: prosePage.paddingBottom,
  },
  onboarding: {
    flexGrow: 1,
    paddingHorizontal: onboardingPage.paddingX,
    paddingBottom: onboardingPage.bottomGap,
  },
  spacer: { flex: 1 },
  // 남는 자리는 본문 위아래로 똑같이 나뉩니다.
  actionsGap: { flex: 1, marginTop: onboardingPage.actionsGap },
});
