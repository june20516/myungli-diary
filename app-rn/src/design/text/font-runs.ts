import { canDraw } from './font-coverage';

export interface FontRun {
  readonly family: string;
  readonly text: string;
}

/** 자기 모양이 없어 앞 글자의 글꼴을 따르는 글자: 결합 부호, 결합자, 변이 선택자. */
const FOLLOWS_PREVIOUS = /^[\p{M}\u200D\u2060\uFE00-\uFE0F]$/u;

/**
 * 글을 글꼴이 같은 구간으로 나눕니다. 글자마다 `families`에서 그릴 수 있는 첫 글꼴을 고릅니다.
 * 어느 글꼴에도 없는 글자는 첫 글꼴로 두어 OS가 고르게 합니다.
 */
export function splitFontRuns(text: string, families: readonly string[]): FontRun[] {
  const [primary = ''] = families;
  const runs: { family: string; text: string }[] = [];
  for (const character of text) {
    const last = runs.at(-1);
    const family =
      last && FOLLOWS_PREVIOUS.test(character)
        ? last.family
        : (families.find((candidate) => canDraw(candidate, codePointOf(character))) ?? primary);
    if (last?.family === family) last.text += character;
    else runs.push({ family, text: character });
  }
  return runs;
}

const codePointOf = (character: string) => character.codePointAt(0) ?? 0;
