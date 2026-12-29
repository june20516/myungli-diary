import type { components } from '@/core/api/gen/schema';
import { isBlankText, linesOf, noticeTextOf, plainTextOf } from '@/core/api/rendered-text';

type RenderedText = components['schemas']['RenderedText'];

const textOf = (...pieces: string[]): RenderedText => ({
  segments: pieces.map((text) => ({ text })),
});
const withTerm: RenderedText = {
  segments: [{ text: '오늘은 ' }, { text: '정관', term: 'ten_god.jeonggwan' }, { text: '의 날' }],
};

test('조각의 글자를 그대로 잇습니다', () => {
  expect(plainTextOf(textOf())).toBe('');
  expect(plainTextOf(withTerm)).toBe('오늘은 정관의 날');
  expect(plainTextOf(textOf(' 앞뒤 ', '공백 '))).toBe(' 앞뒤 공백 ');
});

test('조각이 없거나 공백뿐이면 빈 문장입니다', () => {
  expect(isBlankText(textOf())).toBe(true);
  expect(isBlankText(textOf('', ' ', '\n'))).toBe(true);
  expect(isBlankText(textOf('오늘은'))).toBe(false);
});

test('배너 문장은 server의 문장이고, 비었으면 null입니다', () => {
  expect(noticeTextOf({ code: 'time_unknown', text: textOf('태어난 시간을 ', '몰라요.') })).toBe(
    '태어난 시간을 몰라요.',
  );
  expect(noticeTextOf({ code: 'time_unknown', text: textOf(' ', '\n') })).toBeNull();
});

test('줄바꿈마다 나누고 용어는 조각마다 남깁니다', () => {
  const text: RenderedText = { segments: [{ text: '뜻\n원' }, { text: '문\n', term: 'a.b' }] };

  expect(linesOf(text)).toEqual([
    { segments: [{ text: '뜻' }] },
    { segments: [{ text: '원' }, { text: '문', term: 'a.b' }] },
    { segments: [] },
  ]);
  expect(linesOf(textOf('한 줄'))).toEqual([textOf('한 줄')]);
});
