import { caretWeightOf } from '@/design/components/sentence/link-label';

test('화살표는 링크 글자가 600부터 굵어집니다', () => {
  expect(caretWeightOf('500')).toBe('regular');
  expect(caretWeightOf('600')).toBe('bold');
  expect(caretWeightOf('700')).toBe('bold');
});
