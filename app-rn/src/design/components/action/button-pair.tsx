import type { ReactNode } from 'react';
import { View } from 'react-native';

import { space } from '../../tokens/gen/tokens';

/**
 * 두 버튼 묶음(`button.pair`, V60). 주 버튼이 위, 조용한 버튼이 아래입니다. 확인 창의 두 버튼은 자기 규칙(V65)이
 * 있어 쓰지 않습니다.
 */
export const ButtonPair = ({ filled, quiet }: { filled: ReactNode; quiet: ReactNode }) => (
  <View testID="button-pair" style={{ gap: space.s8 }}>
    {filled}
    {quiet}
  </View>
);
