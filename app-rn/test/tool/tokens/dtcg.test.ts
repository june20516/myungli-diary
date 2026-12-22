import { parseColor, resolveTheme, TokenError } from '../../../tool/tokens/dtcg';

const color = (value: string) => ({ $type: 'color', $value: value });

test('참조 체인을 풀고 파일에 적힌 순서를 지킵니다', () => {
  const theme = resolveTheme([
    { color: { a: color('{color.b}'), b: color('{color.c}') } },
    { color: { c: { $type: 'color', $value: { hex: '#ABCDEF', alpha: 0.5 } } } },
  ]);

  expect([...theme.keys()]).toEqual(['color.a', 'color.b', 'color.c']);
  expect(parseColor(theme.get('color.a')?.value)).toEqual({ hex: '#abcdef', alpha: 0.5 });
});

test.each([
  ['깨진 참조', [{ color: { a: color('{color.missing}') } }], 'color.missing'],
  ['순환 참조', [{ color: { a: color('{color.b}'), b: color('{color.a}') } }], '순환 참조'],
  [
    '파일 사이의 같은 이름',
    [{ color: { a: color('x') } }, { color: { a: color('x') } }],
    '여러 파일',
  ],
  ['없는 $type', [{ color: { a: { $value: 1 } } }], '$type'],
])('%s는 TokenError입니다', (_, files, message) => {
  expect(() => resolveTheme(files)).toThrow(TokenError);
  expect(() => resolveTheme(files)).toThrow(message);
});

test.each([{ hex: 'red' }, { hex: '#ffffff', alpha: 2 }, '#ffffff'])(
  '규약과 다른 색은 TokenError입니다: %j',
  (value) => {
    expect(() => parseColor(value)).toThrow(TokenError);
  },
);
