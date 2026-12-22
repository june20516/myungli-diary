import { requireOptionalNativeModule } from 'expo';

const nativeModule = requireOptionalNativeModule<{ scale(size: number): number }>('TextScale');

/**
 * Android의 글자 설정을 곱한 크기(dp). Android 14부터는 큰 글자일수록 덜 키우므로 배율 하나로 나타낼 수 없고,
 * RN은 그 값을 JS에 주지 않습니다. iOS에는 없습니다.
 */
export const scaleForAndroid = nativeModule?.scale.bind(nativeModule);
