import { graphemeCount, takeGraphemes } from '@/design/text/graphemes';

const FAMILY = '👨‍👩‍👧';

test('코드가 여럿인 이모지도 한 글자로 셉니다', () => {
  expect(graphemeCount(`가${FAMILY}🇰🇷`)).toBe(3);
  expect(graphemeCount('')).toBe(0);
});

test('이모지를 쪼개지 않고 앞에서부터 남깁니다', () => {
  expect(takeGraphemes(`가${FAMILY}나다`, 2)).toBe(`가${FAMILY}`);
  expect(takeGraphemes(`가${FAMILY}`, 2)).toBe(`가${FAMILY}`);
  expect(takeGraphemes('가나', 5)).toBe('가나');
});
