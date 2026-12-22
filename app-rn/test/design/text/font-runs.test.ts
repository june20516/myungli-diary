import { encodeRanges } from '../../../tool/fonts/code-point-ranges';

import { canDraw, decodeRanges, isInRanges } from '@/design/text/font-coverage';
import { splitFontRuns } from '@/design/text/font-runs';

const JP = 'Pretendard JP';
const SUPPLEMENT = 'Myungli Hanja Supplement';

test('구간을 적고 읽으면 같은 글자 집합입니다', () => {
  const codePoints = [0x20, 0x21, 0x22, 0x41, 0xac00, 0xac01, 0x1f600];
  const boundaries = decodeRanges(encodeRanges([...codePoints].reverse()));

  const found = [0x1f, ...codePoints, 0x23, 0x40, 0x42, 0xac02, 0x1f601].filter((codePoint) =>
    isInRanges(boundaries, codePoint),
  );
  expect(found).toEqual(codePoints);
});

test('글꼴마다 그릴 수 있는 글자를 압니다', () => {
  const draws = (family: string, character: string) =>
    canDraw(family, character.codePointAt(0) ?? 0);

  expect(draws('Gowun Dodum', '가')).toBe(true);
  expect(draws('Gowun Dodum', '壬')).toBe(false);
  expect(draws(JP, '壬')).toBe(true);
  expect(draws(JP, '罡')).toBe(false);
  expect(draws(SUPPLEMENT, '罡')).toBe(true);
  expect(draws('sans-serif', '가')).toBe(false);
});

test('글꼴에 없는 글자만 다음 글꼴로 나눕니다', () => {
  expect(splitFontRuns('괴강 魁罡이에요', ['Gowun Dodum', JP, SUPPLEMENT])).toEqual([
    { family: 'Gowun Dodum', text: '괴강 ' },
    { family: JP, text: '魁' },
    { family: SUPPLEMENT, text: '罡' },
    { family: 'Gowun Dodum', text: '이에요' },
  ]);
});

test('결합자는 앞 글자를 따르고, 아무 글꼴에도 없는 글자는 첫 글꼴에 둡니다', () => {
  expect(splitFontRuns('壬\u2060이 😀', ['Gowun Dodum', JP])).toEqual([
    { family: JP, text: '壬\u2060' },
    { family: 'Gowun Dodum', text: '이 😀' },
  ]);
  expect(splitFontRuns('', ['Gowun Dodum'])).toEqual([]);
});
