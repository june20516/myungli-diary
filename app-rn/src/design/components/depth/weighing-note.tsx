import { StyleSheet, View } from 'react-native';

import { AppIcon, iconSizeBeside } from '../../elements/app-icon';
import { AppText } from '../../text/app-text';
import { useLineMetrics } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';

/** 마무리 상자의 치수(`explain-sheet` `weighingNote`). */
export const weighingNote = {
  marginTop: space.s12,
  padding: space.s12,
  radius: radii.md,
  icon: { name: 'check', weight: 'regular', gap: space.s8 },
} as const;

/** 흉한 신살의 뜻 바로 아래에 두는 마무리 한 줄(D124 ⑦, V120). 누를 수 없고 잠기지 않습니다. */
export function WeighingNote({ text }: { text: string }) {
  const { colors, type } = useTheme();
  const { height } = useLineMetrics({ type: 'captionLg' });
  const { icon } = weighingNote;
  return (
    <View testID="weighing-note" style={[styles.box, { backgroundColor: colors.fillSoft }]}>
      <View style={[styles.firstLine, { height }]}>
        <AppIcon
          name={icon.name}
          size={iconSizeBeside(type.captionLg.fontSize)}
          weight={icon.weight}
          color={colors.actionPrimary}
          scalesWithText
        />
      </View>
      <AppText type="captionLg" color={colors.textSecondary} style={styles.text}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: weighingNote.icon.gap,
    marginTop: weighingNote.marginTop,
    padding: weighingNote.padding,
    borderRadius: weighingNote.radius,
  },
  firstLine: { justifyContent: 'center' },
  text: { flex: 1 },
});
