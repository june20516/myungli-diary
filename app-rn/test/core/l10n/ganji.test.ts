import { branches, pillarReading, stems } from '@/core/l10n/ganji';
import { messagesByLanguage } from '@/core/l10n/messages';

const { ko } = messagesByLanguage;

test('천간의 한자와 오행: 목화토금수가 둘씩입니다', () => {
  const glyphs = Object.values(stems);
  expect(glyphs.map(({ hanja }) => hanja).join('')).toBe('甲乙丙丁戊己庚辛壬癸');
  expect(glyphs.map(({ element }) => element)).toEqual(
    ['wood', 'fire', 'earth', 'metal', 'water'].flatMap((element) => [element, element]),
  );
});

test('지지의 한자와 본기 오행', () => {
  const glyphs = Object.values(branches);
  expect(glyphs.map(({ hanja }) => hanja).join('')).toBe('子丑寅卯辰巳午未申酉戌亥');
  expect(glyphs.map(({ element }) => element).join(' ')).toBe(
    'water earth wood wood earth fire fire earth metal metal earth water',
  );
});

test('간지의 독음은 두 글자를 이어 읽습니다', () => {
  expect(pillarReading(ko, 'gyeong', 'shin')).toBe('경신');
  expect(pillarReading(ko, 'gap', 'ja')).toBe('갑자');
});
