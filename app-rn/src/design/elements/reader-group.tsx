import type { Ref } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ViewHandle } from '../interaction/ink-pressable';

/**
 * 안에 따로 누르는 자리가 있는 묶음의 이름. RN은 읽는 요소 안의 요소를 읽지 않으므로, 감싸는 대신 묶음 맨 앞에
 * 자리를 차지하지 않는 요소로 깝니다. 이름이 이미 말한 글자는 `hiddenFromReader`로 뺍니다.
 */
export const ReaderGroupName = ({
  label,
  role,
  ref,
}: {
  label: string;
  role?: 'progressbar' | 'heading' | undefined;
  ref?: Ref<ViewHandle> | undefined;
}) => (
  <View
    {...(ref && { ref })}
    accessible
    accessibilityLabel={label}
    role={role}
    pointerEvents="none"
    style={StyleSheet.absoluteFill}
  />
);
