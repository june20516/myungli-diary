import { parse } from 'yaml';

import { readContract } from '../../support/contract-files';

import {
  DIGIT_READINGS,
  type JosaClass,
  josaClass,
  LETTER_READINGS,
  TRAILING_ZERO_READINGS,
} from '@/core/l10n/josa-class';

interface JosaPair {
  marker: string;
  with_batchim: string;
  without_batchim: string;
  rieul?: string;
  fallback: string;
}

interface JosaRules {
  pairs: JosaPair[];
  readings: {
    digits: Record<string, string>;
    trailing_zeros: Record<string, string>;
    latin: Record<string, string>;
    hanja: Record<string, string>;
  };
  examples: { text: string; expected: string }[];
}

const { pairs, readings, examples } = parse(
  readContract('docs/identity/writing/rules/josa.yaml'),
) as JosaRules;

/** writing이 ARB select로 펼치는 가지와 같게 고릅니다. */
const choices = (pair: JosaPair): Record<JosaClass, string> => ({
  final: pair.with_batchim,
  rieul: pair.rieul ?? pair.with_batchim,
  none: pair.without_batchim,
  other: pair.fallback,
});

test.each(examples)('$text → $expected', ({ text, expected }) => {
  const pair = pairs.find(({ marker }) => text.endsWith(marker));
  if (!pair) throw new Error(`조사 표기가 없습니다: ${text}`);
  const shown = text.slice(0, -pair.marker.length);

  expect(shown + choices(pair)[josaClass(shown)]).toBe(expected);
});

test('읽기 표가 규칙 원본과 같습니다', () => {
  expect(DIGIT_READINGS).toEqual(Object.values(readings.digits));
  expect(TRAILING_ZERO_READINGS).toEqual(Object.values(readings.trailing_zeros));
  expect(LETTER_READINGS).toEqual({ ...readings.latin, ...readings.hanja });
});

test.each<[string, string, JosaClass]>([
  ['ㄹ 아닌 받침', '남색', 'final'],
  ['ㄹ 받침', '물', 'rieul'],
  ['받침 없음', '보라', 'none'],
  ['자모가 나뉜 글자(NFD)', '남색'.normalize('NFD'), 'final'],
  ['KELVIN SIGN은 NFC로 K', String.fromCodePoint(0x212a), 'none'],
  ['호환 한자는 NFC로 辰', String.fromCodePoint(0xf971), 'final'],
  ['만보다 큰 자릿수', '1000000', 'final'],
  ['소문자', 'l', 'rieul'],
  ['빈 문자열', '', 'other'],
  ['가나', 'さくら', 'other'],
  ['전각 숫자', String.fromCodePoint(0xff11), 'other'],
  ['천간지지가 아닌 한자', '木', 'other'],
  ['점 없는 i', String.fromCodePoint(0x131), 'other'],
  ['긴 s', String.fromCodePoint(0x17f), 'other'],
  ['이모지', '가🙂', 'other'],
])('%s', (_, shown, expected) => {
  expect(josaClass(shown)).toBe(expected);
});
