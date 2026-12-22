import { StyleSheet, View } from 'react-native';

import { AppText } from '../text/app-text';
import { useTheme } from '../theme/theme';
import { radii } from '../tokens/gen/tokens';

/** 상태 꼬리표(`tag.status`): 일정의 "진행 중"과 "다음", 대운의 "지금", 세운의 "올해". */
export function StatusTag({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <View testID="status-tag" style={[styles.status, { backgroundColor: colors.statusBg }]}>
      <AppText type="labelMd" color={colors.statusFg}>
        {label}
      </AppText>
    </View>
  );
}

/** '나' 꼬리표(`tag.me`): 일간 칸의 오른쪽 위 모서리에 겹칩니다. 놓는 자리는 쓰는 쪽이 정합니다. */
export function MeTag({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <View testID="me-tag" style={[styles.me, { backgroundColor: colors.actionPrimary }]}>
      <AppText
        type="labelMd"
        size={10}
        weight="700"
        color={colors.actionOnPrimary}
        numberOfLines={1}
        ellipsizeMode="clip"
      >
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  status: { borderRadius: radii.full, paddingHorizontal: 8, paddingVertical: 2 },
  me: { borderRadius: radii.full, paddingHorizontal: 6, paddingVertical: 1 },
});
