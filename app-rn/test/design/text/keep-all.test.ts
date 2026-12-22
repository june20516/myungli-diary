import { applyKeepAll } from '@/design/text/keep-all';

/** 결합자를 눈에 보이는 `_`로 바꿉니다. */
const keepAll = (text: string, language: 'ko' | 'en' | 'ja' = 'ko') =>
  applyKeepAll(language, text).replaceAll('\u2060', '_');

test.each([
  ['오늘 하루', '오_늘 하_루'],
  ['운이 좋아요.', '운_이 좋_아_요_.'],
  ['壬水 일간이에요', '壬水 일_간_이_에_요'],
  ['용신(用神)은', '용_신_(用神)_은'],
  ['2026년', '2026_년'],
  ['abc def', 'abc def'],
  ['전각\u3000공백', '전_각\u3000공_백'],
  ['가\n나', '가\n나'],
])('한글이 닿은 자리만 잇습니다: %s', (text, expected) => {
  expect(keepAll(text)).toBe(expected);
});

test('이모지, 결합 부호, 이미 있는 결합자 둘레에는 넣지 않습니다', () => {
  expect(keepAll('해👨‍👩‍👧요')).toBe('해👨‍👩‍👧요');
  expect(keepAll('가\u0301나')).toBe('가\u0301나');
  expect(keepAll('가\u2060나')).toBe('가_나');
});

test('영어와 일본어는 그대로 둡니다', () => {
  expect(keepAll('한글 text', 'en')).toBe('한글 text');
  expect(keepAll('한글と', 'ja')).toBe('한글と');
});
