import { parseMessage } from '../../../tool/messages/parse-message';

const count = { kind: 'placeholder', name: 'count' };

test('작은따옴표와 #은 글자 그대로입니다', () => {
  expect(parseMessage("Don't '{count}' #")).toEqual(["Don't '", count, "' #"]);
});

test('plural과 select 갈래 안의 매개변수도 풉니다', () => {
  expect(parseMessage('결과 {count, plural, one{하나} other{{count}개}}!')).toEqual([
    '결과 ',
    { kind: 'plural', name: 'count', options: { one: ['하나'], other: [count, '개'] } },
    '!',
  ]);
  expect(parseMessage('{p}{pJosa, select, none{가} other{이(가)}}')).toEqual([
    { kind: 'placeholder', name: 'p' },
    { kind: 'select', name: 'pJosa', options: { none: ['가'], other: ['이(가)'] } },
  ]);
});

test.each([
  ['날짜 서식', '{day, date, short}'],
  ['숫자 서식', '{count, number}'],
  ['정확한 수', '{count, plural, =0{없음} other{있음}}'],
  ['offset', '{count, plural, offset:1 other{있음}}'],
  ['other 없음', '{count, plural, one{하나}}'],
  ['닫지 않은 괄호', '안녕 {name'],
  ['짝 없는 괄호', '안녕 }'],
])('모르는 문법이면 실패합니다: %s', (_, source) => {
  expect(() => parseMessage(source)).toThrow('문구를 풀 수 없습니다');
});
