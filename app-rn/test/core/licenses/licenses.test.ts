import { readdirSync } from 'node:fs';

import { findLicense, licenses } from '@/core/licenses/licenses';

test('이름이 겹치지 않고 모두 전문이 있습니다', () => {
  expect(new Set(licenses.map(({ name }) => name)).size).toBe(licenses.length);
  expect(licenses.filter(({ text }) => text.trim() === '')).toEqual([]);
});

test('도시 자료의 출처와 라이선스를 적습니다(CC BY 4.0, #312)', () => {
  const text = findLicense('GeoNames')?.text;
  expect(text).toContain('GeoNames, https://www.geonames.org/');
  expect(text).toContain('https://creativecommons.org/licenses/by/4.0/');
});

test('앱에 심은 글꼴마다 OFL 전문이 있습니다', () => {
  const fonts = ['Gowun Dodum', 'Myungli Hanja Supplement', 'Pretendard', 'Pretendard JP'];
  const names = [...fonts, 'Zen Maru Gothic'];
  expect(readdirSync('assets/fonts')).toHaveLength(names.length);
  for (const name of names) expect(findLicense(name)?.text).toContain('SIL OPEN FONT LICENSE');
});
