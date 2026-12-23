import { StyleSheet, View } from 'react-native';

import { FilledIcon, iconSizeBeside } from '../../elements/app-icon';
import { AppText } from '../../text/app-text';
import { ClippedLines } from '../../text/clipped-lines';
import { useLineMetrics } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';
import { space } from '../../tokens/gen/tokens';

/** 칸 아래의 오류 한 줄(`text-field`와 `input-step`의 `errorLine`). 빨간색을 쓰지 않고, 두 줄까지입니다. */
export function FieldErrorLine({ text }: { text: string }) {
  const { type } = useTheme();
  const { exactHeight } = useLineMetrics({ type: 'captionLg' });
  return (
    <View testID="field-error-line" style={styles.row}>
      {/* 경고 표시는 첫 줄의 가운데에 놓입니다. */}
      <View style={[styles.mark, { height: exactHeight }]}>
        <FilledIcon
          name="warningCircle"
          size={iconSizeBeside(type.captionLg.fontSize)}
          scalesWithText
        />
      </View>
      <ClippedLines type="captionLg" lines={2} style={styles.text}>
        <AppText type="captionLg" leading="proportional">
          {text}
        </AppText>
      </ClippedLines>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.s8 },
  mark: { justifyContent: 'center' },
  text: { flex: 1 },
});
