import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { BackdropHost } from '@/design/components/frame/frame-surface';
import { useTheme } from '@/design/theme/theme';

const STRIPE_COUNT = 16;
const HEIGHT = 260;

/** 줄무늬 위에 틀을 올려 반투명과 흐림이 보이게 합니다. */
export const OverStripes = ({ children }: { children: ReactNode }) => (
  <View style={styles.box}>
    <BackdropHost behind={<Stripes />}>
      <View style={styles.bottom}>{children}</View>
    </BackdropHost>
  </View>
);

function Stripes() {
  const { colors } = useTheme();
  return (
    <View style={styles.stripes}>
      {Array.from({ length: STRIPE_COUNT }, (_, index) => (
        <View
          key={index}
          style={[
            styles.stripe,
            { backgroundColor: colors.actionPrimary, opacity: index % 2 === 0 ? 1 : 0.3 },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: '100%', height: HEIGHT },
  stripes: { flex: 1, flexDirection: 'row' },
  stripe: { flex: 1 },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0 },
});
