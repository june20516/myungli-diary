import { bundledFonts } from './gen/bundled-fonts';

/** 구간의 시작과 끝(끝은 포함하지 않음)을 번갈아 적은 오름차순 목록. */
type Boundaries = readonly number[];

/** `tool/fonts/code-point-ranges.ts`가 적은 구간을 읽습니다. */
export function decodeRanges(encoded: string): Boundaries {
  const boundaries: number[] = [];
  let end = 0;
  for (const range of encoded.split(' ')) {
    const [gap = '', length = ''] = range.split(',');
    const start = end + parseInt(gap, 36);
    end = start + parseInt(length, 36);
    boundaries.push(start, end);
  }
  return boundaries;
}

/** `codePoint`보다 작거나 같은 경계의 수가 홀수면 구간 안입니다. */
export function isInRanges(boundaries: Boundaries, codePoint: number): boolean {
  let low = 0;
  let high = boundaries.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((boundaries[middle] ?? Infinity) <= codePoint) low = middle + 1;
    else high = middle;
  }
  return low % 2 === 1;
}

const decoded = new Map<string, Boundaries>();

/** 앱에 심은 글꼴 `family`가 글자를 그릴 수 있는지. 심지 않은 글꼴이면 false입니다. */
export function canDraw(family: string, codePoint: number): boolean {
  const font = bundledFonts[family];
  if (!font) return false;
  let boundaries = decoded.get(family);
  if (!boundaries) {
    boundaries = decodeRanges(font.coverage);
    decoded.set(family, boundaries);
  }
  return isInRanges(boundaries, codePoint);
}
