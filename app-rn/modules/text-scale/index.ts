import { requireOptionalNativeModule } from 'expo';

const nativeModule = requireOptionalNativeModule<{
  scale(size: number): number;
  isBoldText(): boolean;
}>('TextScale');

/**
 * Android의 글자 설정을 곱한 크기(dp). Android 14부터는 큰 글자일수록 덜 키우므로 배율 하나로 나타낼 수 없고,
 * RN은 그 값을 JS에 주지 않습니다. iOS에는 없습니다.
 */
export const scaleForAndroid = nativeModule?.scale.bind(nativeModule);

/**
 * Android의 "굵은 텍스트" 설정이 켜져 있는지. 켜져 있으면 RN이 글을 알맞게 두껍게 그리도록 글꼴도 준비합니다.
 * 설정이 바뀌면 화면이 새로 만들어집니다. iOS에는 없습니다.
 */
export const isBoldTextOnAndroid = (): boolean => nativeModule?.isBoldText() ?? false;
