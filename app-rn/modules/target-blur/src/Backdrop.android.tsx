import { requireNativeView } from 'expo';
import type { ViewProps } from 'react-native';

import type { BackdropBlurProps } from './backdrop-props';

const NativeBackdropBlur = requireNativeView<Omit<BackdropBlurProps, 'scheme'>>(
  'TargetBlur',
  'BackdropBlur',
);

/** `BackdropBlur` 뒤로 비칠 화면. 흐리는 쪽은 이 view의 형제이거나 형제의 자손이어야 합니다. */
export const BackdropSource = requireNativeView<ViewProps>('TargetBlur', 'BackdropSource');

/**
 * 뒤에 있는 화면을 흐립니다. `expo-blur`의 Android 흐림은 세기를 바꿔도 반경이 그대로이고 잡티를 얹어 쓰지
 * 않습니다(AQ7-A12).
 */
export const BackdropBlur = ({ scheme: _, ...props }: BackdropBlurProps) => (
  <NativeBackdropBlur {...props} />
);
