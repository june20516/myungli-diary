import { renderHook } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { setFontScale } from '../../support/design-harness';

import { iosScaleOf, type ScalesWithText, useTextScaler } from '@/design/text/text-scale';

const mockAndroidScale = jest.fn((size: number) => (size < 20 ? size * 2 : size * 1.5));
jest.mock('../../../modules/text-scale', () => ({
  scaleForAndroid: (size: number) => mockAndroidScale(size),
}));

const platform = Platform.OS;
afterEach(() => {
  Platform.OS = platform;
});

async function scalerFor(os: typeof Platform.OS, scalesWithText?: ScalesWithText) {
  Platform.OS = os;
  return (await renderHook(() => useTextScaler(scalesWithText))).result.current;
}

test('Android는 크기마다 OS가 정한 배율을 씁니다', async () => {
  setFontScale(2);
  const scale = await scalerFor('android');
  expect([scale(10), scale(20)]).toEqual([20, 30]);
});

test('iOS는 모든 크기에 같은 배율을 씁니다', async () => {
  setFontScale(1.118);
  const scale = await scalerFor('ios');
  expect(scale(10)).toBeCloseTo(11.18);
});

test.each([
  [1.353, 1.353],
  [1.786, 28 / 17],
  [3.571, 53 / 17],
])('iOS 배율 %d은 본문 크기의 비율 %d로 바꿉니다', (reactNative, scale) => {
  expect(iosScaleOf(reactNative)).toBe(scale);
});

test('상한에서 멈추고, 끄면 토큰의 크기 그대로입니다', async () => {
  setFontScale(2);
  expect((await scalerFor('android', { max: 1.3 }))(10)).toBeCloseTo(13);
  expect((await scalerFor('android', false))(10)).toBe(10);
});
