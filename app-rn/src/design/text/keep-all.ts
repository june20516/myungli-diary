import type { AppLanguage } from '@/core/l10n/messages';

/** 줄바꿈 없는 결합자(WORD JOINER). 글자 사이에 두면 그 사이에서 줄이 바뀌지 않습니다. */
export const WORD_JOINER = '\u2060';

/**
 * 한국어는 어절 단위로만 줄을 바꿉니다(명세 `wordBreak: keep-all`).
 *
 * OS는 한글 음절 사이에서도 줄을 바꾸므로, 어절 안에서 한글이 닿은 글자 사이에 결합자를 넣습니다. 이모지나 결합
 * 부호처럼 묶어 그리는 글자 둘레에는 넣지 않습니다. 영어와 일본어는 그대로 둡니다.
 *
 * 그리는 용도입니다. 스크린리더 라벨과 풀이 키에는 원문을 씁니다.
 */
export function applyKeepAll(language: AppLanguage, text: string): string {
  if (language !== 'ko') return text;
  let result = '';
  let previous: string | undefined;
  for (const character of text) {
    if (previous !== undefined && canJoin(previous, character)) result += WORD_JOINER;
    result += character;
    previous = character;
  }
  return result;
}

const canJoin = (before: string, after: string) =>
  (isHangul(before) || isHangul(after)) && isPlain(before) && isPlain(after);

const isHangul = (character: string) =>
  /^[\u1100-\u11FF\u3130-\u318F\uA960-\uA97F\uAC00-\uD7FF]$/.test(character);

/** 한 글자로 서는 BMP 글자. 공백, 결합자, 변이 선택자, 결합 부호는 아닙니다. */
const isPlain = (character: string) =>
  /^[\0-\uFFFF]$/u.test(character) &&
  !/^[ \t\n\r\u3000\u2060\u200D\uFE00-\uFE0F\p{M}]$/u.test(character);
