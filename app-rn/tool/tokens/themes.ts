import { resolveTheme, TokenError, type ResolvedTheme, type TokenFile } from './dtcg';

/** 색 모드와 글자 언어를 푼 결과. 영어는 한국어 글자 파일을 씁니다. */
export interface TokenThemes {
  lightKo: ResolvedTheme;
  darkKo: ResolvedTheme;
  lightJa: ResolvedTheme;
}

/** 토큰 파일로 테마를 풀고, 짝 파일(라이트와 다크, 한국어와 일본어)의 이름이 같은지 확인합니다. */
export function loadThemes(readTokenFile: (fileName: string) => TokenFile): TokenThemes {
  const theme = (mode: string, typography: string) =>
    resolveTheme(
      ['primitive', `color.${mode}`, typography].map((name) =>
        readTokenFile(`${name}.tokens.json`),
      ),
    );

  const themes = {
    lightKo: theme('light', 'typography'),
    darkKo: theme('dark', 'typography'),
    lightJa: theme('light', 'typography.ja'),
  };
  checkSameNames('라이트와 다크', themes.lightKo, themes.darkKo);
  checkSameNames('한국어와 일본어', themes.lightKo, themes.lightJa);
  return themes;
}

function checkSameNames(pair: string, a: ResolvedTheme, b: ResolvedTheme): void {
  const missing = [
    ...[...a.keys()].filter((name) => !b.has(name)),
    ...[...b.keys()].filter((name) => !a.has(name)),
  ];
  if (missing.length > 0) {
    throw new TokenError(`${pair} 짝 파일의 토큰 이름이 다릅니다: ${missing.join(', ')}`);
  }
}
