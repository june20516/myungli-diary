import { readFileSync } from 'node:fs';

import { readContract } from '../support/contract-files';

import { breathingDots } from '@/design/components/action/breathing-dots';
import { primaryButtonHeights } from '@/design/components/action/primary-button';
import { KAKAO_SYMBOL, vectorLogos } from '@/design/components/action/provider-logo';
import {
  SETTINGS_NOTE_MAX_LINES,
  SETTINGS_ROW_MIN_HEIGHT,
} from '@/design/components/action/settings-row';
import { shareButtonSizes } from '@/design/components/action/share-button';
import {
  googleLabel,
  labelInsetOf,
  providerColors,
  socialButtonSizes,
} from '@/design/components/action/social-login-button';
import { providerOrder, socialProviders } from '@/design/components/action/social-providers';

interface Px {
  value: number;
}
interface Component {
  id: string;
  variants: { id: string; parts?: unknown }[];
  parts: unknown;
  states: Record<string, { parts?: unknown }>;
}

const { components } = JSON.parse(readContract('docs/identity/design/components/action.json')) as {
  components: Component[];
};

function specOf(id: string): Component {
  const spec = components.find((component) => component.id === id);
  if (!spec) throw new Error(`${id} 명세가 없습니다`);
  return spec;
}
// 부르는 쪽이 명세 JSON에서 읽을 모양을 정합니다.
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
const partsOf = <Parts>(id: string, variant?: string): Parts => {
  const spec = specOf(id);
  const source = variant ? spec.variants.find((candidate) => candidate.id === variant) : spec;
  return source?.parts as Parts;
};

/** `#000000`과 투명도 0.3을 `rgba(0, 0, 0, 0.3)`으로 적습니다. */
const rgba = ({ color, opacity }: { color: string; opacity: number }) => {
  const channels = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
  return `rgba(${[...channels, opacity].join(', ')})`;
};

test('변형과 상태의 종류가 명세와 같습니다', () => {
  const kinds = (id: string) => [
    specOf(id).variants.map((variant) => variant.id),
    Object.keys(specOf(id).states),
  ];
  expect(kinds('primary-button')).toEqual([
    ['filled', 'quiet', 'destructive'],
    ['pressed', 'disabled', 'loading'],
  ]);
  expect(kinds('share-button')).toEqual([['icon', 'soft'], ['pressed']]);
  expect(kinds('settings-row')).toEqual([
    ['navigate', 'value', 'toggle', 'select', 'readonly', 'destructive'],
    ['pressed', 'disabled'],
  ]);
  expect(kinds('social-login-button')).toEqual([
    [...socialProviders],
    ['pressed', 'loading', 'disabled', 'connected'],
  ]);
});

test('primary-button, share-button, settings-row: 크기', () => {
  const primary = partsOf<{ container: { height: Px }; dots: { count: number; size: Px } }>(
    'primary-button',
  );
  expect(primaryButtonHeights.regular).toBe(primary.container.height.value);
  expect(breathingDots).toMatchObject({
    count: primary.dots.count,
    size: primary.dots.size.value,
  });

  expect(shareButtonSizes).toEqual({
    target: partsOf<{ target: Px }>('share-button', 'icon').target.value,
    soft: partsOf<{ container: { height: Px } }>('share-button', 'soft').container.height.value,
  });

  const settings = partsOf<{ row: { minHeight: Px }; groupNote: { maxLines: number } }>(
    'settings-row',
  );
  expect(SETTINGS_ROW_MIN_HEIGHT).toBe(settings.row.minHeight.value);
  expect(SETTINGS_NOTE_MAX_LINES).toBe(settings.groupNote.maxLines);
});

describe('social-login-button', () => {
  test('쌓는 순서', () => {
    const { base, top } = partsOf<{
      stack: { order: { base: string[]; top: Record<'ko' | 'en' | 'ja', string> } };
    }>('social-login-button').stack.order;
    expect(socialProviders).toEqual(base);
    for (const language of ['ko', 'en', 'ja'] as const) {
      expect(providerOrder(language)[0]).toBe(top[language]);
    }
  });

  test('LINE 가이드의 색', () => {
    const line = partsOf<{
      container: { bg: string };
      label: { fg: string };
      separator: { color: string; opacity: number };
      pressed: { overlay: { color: string; opacity: number } };
      disabled: Record<'border' | 'fg', { color: string; opacity: number }> & { bg: string };
    }>('social-login-button', 'line');
    expect(providerColors.line).toEqual({
      background: line.container.bg,
      label: line.label.fg,
      separator: rgba(line.separator),
      pressedOverlay: rgba(line.pressed.overlay),
      disabled: {
        background: line.disabled.bg,
        border: rgba(line.disabled.border),
        label: rgba(line.disabled.fg),
      },
    });
  });

  test('Google 가이드의 색과 글자 크기', () => {
    type Mode = Record<'bg' | 'border' | 'fg', string>;
    const { container, label } = partsOf<{
      container: { lightMode: Mode; darkMode: Mode };
      label: { fontSize: Px; lineHeight: Px };
    }>('social-login-button', 'google');
    const colorsOf = ({ bg, border, fg }: Mode) => ({ background: bg, border, label: fg });
    expect(providerColors.google).toEqual({
      light: colorsOf(container.lightMode),
      dark: colorsOf(container.darkMode),
    });
    expect(googleLabel).toEqual({
      fontSize: label.fontSize.value,
      lineHeight: label.lineHeight.value,
    });
  });

  test('로고, 배지, 흐림, 글자 자리', () => {
    type Badge = { bg: string } | { lightMode: { bg: string }; darkMode: { bg: string } };
    const { container, logo } = partsOf<{ container: { height: Px }; logo: { size: Px } }>(
      'social-login-button',
    );
    const { connected, disabled } = specOf('social-login-button').states as Record<
      'connected' | 'disabled',
      { parts: unknown }
    >;
    const { badge } = (
      connected.parts as {
        logo: {
          badge: { size: Px; symbolSize: Px; kakao: { symbol: string } } & Record<string, Badge>;
        };
      }
    ).logo;
    expect(socialButtonSizes).toEqual({
      minHeight: container.height.value,
      logo: logo.size.value,
      logoInset: 16,
      badge: badge.size.value,
      badgeSymbol: badge.symbolSize.value,
      disabledOpacity: (disabled.parts as { container: { opacity: number } }).container.opacity,
    });
    expect(KAKAO_SYMBOL).toBe(badge.kakao.symbol);
    expect(badge.apple).toMatchObject({
      lightMode: { bg: providerColors.apple.light.background },
      darkMode: { bg: providerColors.apple.dark.background },
    });

    // 명세는 폭 320 버튼에서 글자 자리를 잽니다.
    const labelWidth = (provider: 'line' | 'kakao') => 320 - 2 * labelInsetOf(provider);
    const line = partsOf<{ label: { width: Px } }>('social-login-button', 'line');
    expect(labelWidth('line')).toBe(line.label.width.value);
    expect(labelWidth('kakao')).toBe(232);
  });

  test('코드에 옮긴 벡터 로고가 공식 자산과 같습니다', () => {
    const asset = (path: string) =>
      readFileSync(`${__dirname}/../../assets/brand/${path}.svg`, 'utf8');
    const attribute = (svg: string, name: string) =>
      new RegExp(`\\s${name}="([^"]+)"`).exec(svg)?.[1];
    for (const [path, logo, fill] of [
      ['kakao/kakao_symbol', vectorLogos.kakao, KAKAO_SYMBOL],
      ['apple/apple_logo_black', vectorLogos.apple, '#000000'],
      ['apple/apple_logo_white', vectorLogos.apple, '#FFFFFF'],
    ] as const) {
      const svg = asset(path);
      expect(logo).toEqual({ viewBox: attribute(svg, 'viewBox'), path: attribute(svg, 'd') });
      expect(svg).toContain(`fill="${fill}"`);
    }
  });
});
