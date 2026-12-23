import { countGraphemes, splitGraphemes } from 'unicode-segmenter/grapheme';

/** 눈에 보이는 글자 수. 이모지 하나는 코드가 여럿이어도 한 글자입니다. */
export const graphemeCount = countGraphemes;

/** 앞에서부터 `max`글자까지만 남깁니다. */
export function takeGraphemes(text: string, max: number): string {
  if (text.length <= max) return text;
  let taken = '';
  let count = 0;
  for (const grapheme of splitGraphemes(text)) {
    if (count === max) break;
    taken += grapheme;
    count += 1;
  }
  return taken;
}
