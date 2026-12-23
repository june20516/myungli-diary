import { View } from 'react-native';

import { story } from '../../story';

import { Seal, sealContentColors, type SealVariant } from '@/design/elements/seal';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';

export default { title: '요소/seal' };

function Day({ variant = 'fill' }: { variant?: SealVariant }) {
  const { colors } = useTheme();
  return (
    <AppText type="bodyUi" color={sealContentColors(colors, variant).text}>
      13
    </AppText>
  );
}

export const Variants = story('변형과 크기', () => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
    <Seal size="paper">
      <Day />
    </Seal>
    <Seal size="row" variant="soft">
      <Day variant="soft" />
    </Seal>
    <Seal size="cell" variant="outline">
      <Day variant="outline" />
    </Seal>
    <Seal size="card" variant="soft" />
  </View>
));
