import { ohaengColorsOf } from '@/design/theme/ohaeng-colors';
import { buildTheme } from '@/design/theme/theme';
import {
  darkColors,
  darkGradients,
  jaFontFamilies,
  jaType,
  koType,
  lightColors,
  lightGradients,
} from '@/design/tokens/gen/tokens';

test('일본어 다크는 다크 색과 일본어 글자입니다', () => {
  expect(buildTheme('dark', 'ja')).toEqual({
    scheme: 'dark',
    colors: darkColors,
    gradients: darkGradients,
    type: jaType,
    fontFamilies: jaFontFamilies,
  });
});

test.each(['ko', 'en'] as const)('%s 라이트는 라이트 색과 한국어 글자입니다', (language) => {
  expect(buildTheme('light', language)).toMatchObject({
    colors: lightColors,
    gradients: lightGradients,
    type: koType,
  });
});

test('오행 칸의 테두리는 금과 수에만 있습니다', () => {
  const borders = (['wood', 'fire', 'earth', 'metal', 'water'] as const).map(
    (element) => ohaengColorsOf(lightColors, element).border,
  );

  expect(borders).toEqual([
    null,
    null,
    null,
    lightColors.ohaengMetalBorder,
    lightColors.ohaengWaterBorder,
  ]);
});
