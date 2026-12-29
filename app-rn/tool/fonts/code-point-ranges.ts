/**
 * 코드 포인트 집합을 짧은 글자로 적습니다. 이어진 구간마다 `앞 구간과의 거리,길이`를 36진수로 적고 공백으로 잇습니다.
 * 읽는 쪽은 `src/design/text/font-coverage.ts`입니다.
 */
export function encodeRanges(codePoints: Iterable<number>): string {
  const sorted = [...new Set(codePoints)].sort((a, b) => a - b);
  const ranges: { start: number; end: number }[] = [];
  for (const codePoint of sorted) {
    const last = ranges.at(-1);
    if (last?.end === codePoint) last.end += 1;
    else ranges.push({ start: codePoint, end: codePoint + 1 });
  }
  return ranges
    .map(({ start, end }, index) => {
      const gap = start - (ranges[index - 1]?.end ?? 0);
      return `${gap.toString(36)},${(end - start).toString(36)}`;
    })
    .join(' ');
}
