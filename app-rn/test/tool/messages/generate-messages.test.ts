import {
  type Arb,
  generateLanguageSource,
  generateMessagesType,
  MESSAGES_HEADER,
} from '../../../tool/messages/generate-messages';

const TEMPLATE: Arb = {
  '@@locale': 'ko',
  start: '시작하기',
  '@start': { description: '시작 버튼' },
  due: '{title}{titleJosa, select, none{가} other{이(가)}} 내일이에요',
  '@due': { placeholders: { title: { type: 'String' }, titleJosa: { type: 'String' } } },
  results: '{count, plural, other{{count}개}}',
  '@results': { placeholders: { count: { type: 'int' } } },
};

test('타입: 매개변수가 없으면 문자열, 있으면 이름과 타입이 있는 함수입니다', () => {
  const source = generateMessagesType(TEMPLATE);

  expect(source.split('\n')[0]).toBe(MESSAGES_HEADER);
  expect(source).toContain('/** 시작 버튼 */\nreadonly start: string;');
  expect(source).toContain(
    'readonly due: (values: { title: string; titleJosa: JosaClass }) => string;',
  );
  expect(source).toContain('readonly results: (values: { count: number }) => string;');
  expect(source).not.toContain('@@');
});

test('갈래는 조건식이 됩니다', () => {
  expect(generateLanguageSource('ko', TEMPLATE, TEMPLATE)).toContain(
    'due: ({ title, titleJosa }) => `${title}${titleJosa === "none" ? `가` : `이(가)`} 내일이에요`',
  );
  const english = { results: '{count, plural, one{{count} result} other{{count} results}}' };
  expect(generateLanguageSource('en', english, TEMPLATE)).toContain('count === 1 ?');
});

test('번역이 없으면 기준 언어 문구를 씁니다', () => {
  expect(generateLanguageSource('ja', {}, TEMPLATE)).toContain('start: "시작하기"');
});

test('TypeScript 템플릿의 특수 글자를 그대로 보입니다', () => {
  const arb = { ...TEMPLATE, results: '`\\ ${count}$' };

  expect(generateLanguageSource('ko', arb, TEMPLATE)).toContain('`\\`\\\\ $${String(count)}$`');
});

test.each([
  ['선언하지 않은 매개변수', { start: '안녕 {name}' }],
  ['이 언어에 없는 복수형', { results: '{count, plural, one{한 개} other{여러 개}}' }],
  ['문자열이 아닌 문구', { start: 1 }],
])('%s면 실패합니다', (_, arb) => {
  expect(() => generateLanguageSource('ko', arb, TEMPLATE)).toThrow(/^ko (start|results): /);
});

test('모르는 매개변수 타입이면 실패합니다', () => {
  const template = { day: '{day}', '@day': { placeholders: { day: { type: 'DateTime' } } } };

  expect(() => generateMessagesType(template)).toThrow('DateTime');
});
