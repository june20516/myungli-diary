import { requireNativeView } from 'expo';
import { Platform, View, type ViewProps } from 'react-native';

export interface BackdropBlurProps extends ViewProps {
  /** 흐림의 표준편차(dp). */
  sigma: number;
}

/**
 * `BackdropBlur` 뒤로 비칠 화면. Android에서 흐리는 쪽은 이 view의 형제이거나 형제의 자손이어야 합니다. iOS는 OS가
 * 뒤를 알아서 흐리므로 그냥 view입니다.
 */
export const BackdropSource =
  Platform.OS === 'android' ? requireNativeView<ViewProps>('TargetBlur', 'BackdropSource') : View;

/**
 * 뒤에 있는 화면을 흐립니다. `expo-blur`는 쓰지 않습니다. Android에서는 세기를 바꿔도 반경이 그대로이고 잡티를
 * 얹으며(AQ7-A12), iOS에서는 흐림을 키울수록 뒤의 색도 바뀝니다(AQ7-A17).
 */
export const BackdropBlur = requireNativeView<BackdropBlurProps>('TargetBlur', 'BackdropBlur');
