import { createContext, type ReactNode, use, useMemo } from 'react';

import {
  type ColorTokens,
  darkColors,
  darkGradients,
  type FontFamilyTokens,
  type GradientTokens,
  jaFontFamilies,
  jaType,
  koFontFamilies,
  koType,
  lightColors,
  lightGradients,
  type TypeTokens,
} from '../tokens/gen/tokens';

import type { AppLanguage } from '@/core/l10n/messages';
import { useLanguage } from '@/core/l10n/messages-context';

export type ColorScheme = 'light' | 'dark';

/** 화면이 읽는 디자인 토큰. */
export interface Theme {
  readonly scheme: ColorScheme;
  readonly colors: ColorTokens;
  readonly gradients: GradientTokens;
  readonly type: TypeTokens;
  readonly fontFamilies: FontFamilyTokens;
}

/** 밝기와 언어에 맞는 테마. 글자는 일본어만 따로이고, 한국어와 영어는 같습니다. */
export function buildTheme(scheme: ColorScheme, language: AppLanguage): Theme {
  const isJapanese = language === 'ja';
  return {
    scheme,
    colors: scheme === 'dark' ? darkColors : lightColors,
    gradients: scheme === 'dark' ? darkGradients : lightGradients,
    type: isJapanese ? jaType : koType,
    fontFamilies: isJapanese ? jaFontFamilies : koFontFamilies,
  };
}

const ThemeContext = createContext<Theme | null>(null);

/** 아래 화면의 밝기를 정합니다. 글자는 `LanguageProvider`의 언어를 따릅니다. */
export function ThemeProvider({ scheme, children }: { scheme: ColorScheme; children: ReactNode }) {
  const language = useLanguage();
  const theme = useMemo(() => buildTheme(scheme, language), [scheme, language]);
  return <ThemeContext value={theme}>{children}</ThemeContext>;
}

export function useTheme(): Theme {
  const theme = use(ThemeContext);
  if (theme === null) throw new Error('ThemeProvider 아래에서 불러야 합니다');
  return theme;
}
