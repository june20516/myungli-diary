import { generateIaSource, IA_HEADER } from '../../../tool/ia/generate-ia';

const screen = (id: string, slots: string[] = []) => ({
  id,
  tab: null,
  presentation: 'page',
  auth: 'any',
  states: [{ id: 'loading' }],
  slots: slots.map((slot) => ({ id: slot })),
  components: ['button'],
  exits: [{ to: 'today' }, { to: 'today' }],
});

test('첫 줄이 생성 안내이고, 같은 화면으로 나가는 길은 한 번만 적습니다', () => {
  const source = generateIaSource({ screens: [screen('today', ['today.bar.title'])] });

  expect(source.split('\n')[0]).toBe(IA_HEADER);
  expect(source).toContain('"id":"today"');
  expect(source).toContain('"states":["loading"],"slots":["today.bar.title"]');
  expect(source).toContain('"exits":["today"]');
});

test('lowerCamelCase 이름이 겹치면 실패합니다', () => {
  expect(() => generateIaSource({ screens: [screen('a-b', ['a.b'])] })).toThrow("'aB'");
});
