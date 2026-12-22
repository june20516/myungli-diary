import type { components } from '@/core/api/gen/schema';
import type { AppLanguage } from '@/core/l10n/messages';

type Segment = components['schemas']['Segment'];

export interface TermPiece {
  readonly kind: 'term';
  readonly label: string;
  /** 풀이를 찾는 키. 화면이나 스크린리더에 내지 않습니다. */
  readonly term: string;
  /** 칩에 공백 없이 붙은 앞뒤 글자(조사, 문장부호). 칩과 함께 줄이 바뀝니다. */
  readonly before: string;
  readonly after: string;
}

export type SentencePiece = { readonly kind: 'text'; readonly text: string } | TermPiece;

/**
 * 문장 조각을 그릴 단위로 나눕니다. 이어진 일반 조각은 하나로 합쳐, 어절이 조각 경계에 걸려도 끊기지 않습니다.
 *
 * 공백으로 어절을 나누는 언어는 용어에 붙은 글자까지 한 덩어리로 묶습니다. 일본어는 용어 앞뒤에서 끊을 수
 * 있습니다. 두 용어 사이의 글자는 앞 용어가 먼저 가져갑니다.
 */
export function sentencePieces(
  segments: readonly Segment[],
  { language, showsTerms }: { language: AppLanguage; showsTerms: boolean },
): SentencePiece[] {
  const terms = showsTerms
    ? segments.filter(({ term, text }) => term !== undefined && text !== '')
    : [];
  // 용어 사이의 일반 글자. 용어가 n개면 n + 1개입니다.
  const gaps: string[] = [];
  let gap = '';
  for (const segment of segments) {
    if (terms.includes(segment)) {
      gaps.push(gap);
      gap = '';
    } else {
      gap += segment.text;
    }
  }
  gaps.push(gap);

  const takeGlue = (index: number, pattern: RegExp): string => {
    if (language === 'ja') return '';
    const text = gaps[index] ?? '';
    gaps[index] = text.replace(pattern, '');
    return pattern.exec(text)?.[0] ?? '';
  };
  const termPieces = terms.map(({ text, term = '' }, index): TermPiece => {
    const before = takeGlue(index, /\S+$/);
    const after = takeGlue(index + 1, /^\S+/);
    return { kind: 'term', label: text, term, before, after };
  });

  return gaps
    .flatMap((text, index): (SentencePiece | undefined)[] => [
      { kind: 'text', text },
      termPieces[index],
    ])
    .filter((piece) => piece !== undefined)
    .filter((piece) => piece.kind === 'term' || piece.text !== '');
}
