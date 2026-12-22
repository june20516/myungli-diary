import { parseColor, TokenError, type ResolvedTheme, type TokenFile } from '../../tool/tokens/dtcg';
import { generateTokensSource, TOKENS_HEADER } from '../../tool/tokens/generate-tokens';
import { loadThemes } from '../../tool/tokens/themes';
import { readContract } from '../support/contract-files';

import {
  darkColors,
  darkGradients,
  iconSizes,
  jaFontFamilies,
  jaType,
  koFontFamilies,
  koType,
  lightColors,
  lightGradients,
  motion,
  borders,
  radii,
  shadows,
  space,
} from '@/design/tokens/gen/tokens';

const readTokenFile = (fileName: string) =>
  JSON.parse(readContract(`docs/identity/design/tokens/${fileName}`)) as TokenFile;

const themes = loadThemes(readTokenFile);

const colorOf = (theme: ResolvedTheme, name: string) => parseColor(theme.get(name)?.value);

/** 생성된 색 문자열을 토큰의 hex와 alpha로 되돌립니다. */
function parseCssColor(css: string) {
  const [, channels] = /^rgba\((.+)\)$/.exec(css) ?? [];
  if (channels === undefined) return { hex: css, alpha: 1 };
  const [red = 0, green = 0, blue = 0, alpha = 0] = channels.split(', ').map(Number);
  const hex = [red, green, blue].map((channel) => channel.toString(16).padStart(2, '0')).join('');
  return { hex: `#${hex}`, alpha };
}

describe('테마 풀기', () => {
  test('seal.fill은 action.primary와, status.bg는 term.bg와 같은 색입니다', () => {
    for (const theme of [themes.lightKo, themes.darkKo]) {
      expect(colorOf(theme, 'color.seal.fill')).toEqual(colorOf(theme, 'color.action.primary'));
      expect(colorOf(theme, 'color.status.bg')).toEqual(colorOf(theme, 'color.term.bg'));
    }
  });

  test('짝 파일의 토큰 이름이 다르면 TokenError입니다', () => {
    const withoutBone = (fileName: string) => {
      const file = structuredClone(readTokenFile(fileName)) as {
        color: { skeleton: { bone?: unknown } };
      };
      if (fileName === 'color.dark.tokens.json') delete file.color.skeleton.bone;
      return file;
    };

    expect(() => loadThemes(withoutBone)).toThrow(TokenError);
    expect(() => loadThemes(withoutBone)).toThrow(/짝 파일.*color\.skeleton\.bone/);
  });
});

describe('생성 소스', () => {
  test('첫 줄이 생성 안내입니다', () => {
    expect(generateTokensSource(themes).split('\n')[0]).toBe(TOKENS_HEADER);
  });

  test('설명의 줄바꿈은 주석의 줄바꿈이 됩니다', () => {
    const token = themes.lightKo.get('color.bg.base');
    if (!token) throw new Error('color.bg.base가 없습니다');
    const lightKo = new Map(themes.lightKo).set(token.name, {
      ...token,
      description: '첫째 줄\n둘째 줄',
    });

    expect(generateTokensSource({ ...themes, lightKo })).toContain(
      '/**\n * 첫째 줄\n * 둘째 줄\n */\nreadonly bgBase: string;',
    );
  });
});

describe('색', () => {
  const RAW_PALETTE = /^color\.(sage|coral|gold|neutral|white)/;
  const roles = [...themes.lightKo.values()]
    .filter(({ type, name }) => type === 'color' && !RAW_PALETTE.test(name))
    .map(({ name }) => name);

  test.each([
    ['라이트', lightColors, themes.lightKo],
    ['다크', darkColors, themes.darkKo],
  ])('%s의 모든 역할이 토큰과 같은 순서, 같은 값입니다', (_, colors, theme) => {
    expect(Object.values(colors).map(parseCssColor)).toEqual(
      roles.map((name) => colorOf(theme, name)),
    );
  });

  test('원시 팔레트는 내지 않습니다', () => {
    expect(
      Object.keys(lightColors).filter((id) => /^(sage|coral|gold|neutral|white)/.test(id)),
    ).toEqual([]);
  });

  test('이름과 값의 예', () => {
    expect(lightColors.ohaengWoodSwatch).toBe('#418e47');
    expect([lightColors.calendarLevelGreat, darkColors.calendarLevelGreat]).toEqual([
      '#ffe6c5',
      '#4d3201',
    ]);
    expect([lightColors.calendarLevelGood, darkColors.calendarLevelGood]).toEqual([
      '#fff0dc',
      '#413626',
    ]);
    expect([lightColors.calendarLevelCaution, darkColors.calendarLevelCaution]).toEqual([
      '#d4d4d3',
      '#2a2a29',
    ]);
    expect([lightColors.chipBg, darkColors.chipBg].map((css) => parseCssColor(css).alpha)).toEqual([
      0.7, 0.08,
    ]);
    expect([lightColors.scrim, darkColors.scrim].map((css) => parseCssColor(css).alpha)).toEqual([
      0.32, 0.5,
    ]);
  });
});

test('글자: 줄 높이는 배수를 곱한 dp이고 tnum은 tabular-nums입니다', () => {
  expect(koType.sentenceCard).toEqual({
    fontFamily: 'Gowun Dodum',
    fontSize: 17,
    fontWeight: '400',
    letterSpacing: 0,
    lineHeight: 28.05,
  });
  expect(jaType.sentenceCard).toMatchObject({ fontFamily: 'Zen Maru Gothic', lineHeight: 29.75 });
  expect(koType.display).toMatchObject({ letterSpacing: -0.48, fontWeight: '600' });
  expect(koType.numericCalendar.fontVariant).toEqual(['tabular-nums']);
});

test('글꼴 묶음은 대체 순서를 지킵니다', () => {
  expect(koFontFamilies.sentence).toEqual(['Gowun Dodum', 'Pretendard', 'sans-serif']);
  expect(koFontFamilies.hanja).toContain('Myungli Hanja Supplement');
  expect(jaFontFamilies.sentence[0]).toBe('Zen Maru Gothic');
});

test('그라데이션', () => {
  expect(lightGradients.today.angle).toBe(160);
  expect(lightGradients.today.stops.map(({ position }) => position)).toEqual([0, 1]);
  expect(darkGradients.today.stops).not.toEqual(lightGradients.today.stops);
  expect(lightGradients.verdictTrack.stops.map(({ color }) => color)).toEqual([
    '#d4d4d3',
    '#ffe6c5',
  ]);
  expect(darkGradients.verdictTrack.stops.map(({ color }) => color)).toEqual([
    '#2a2a29',
    '#4d3201',
  ]);
});

test('간격, 반경, 선, 아이콘, 움직임, 그림자', () => {
  expect([space.s16, space.s20, radii.md, borders.hairline]).toEqual([16, 20, 12, 0.5]);
  expect(iconSizes).toEqual({ s16: 16, s20: 20, s24: 24, s28: 28 });
  expect(motion).toMatchObject({
    short: 200,
    toastHold: 2500,
    seep: [0.2, 0.7, 0.2, 1],
    pageDuration: 320,
    pageEasing: [0.2, 0.8, 0.2, 1],
    pageOffset: 24,
  });
  expect(shadows.raised).toEqual([
    { offsetX: 0, offsetY: 4, blurRadius: 16, spreadDistance: 0, color: 'rgba(43, 43, 42, 0.14)' },
  ]);
});
