import { sentencePieces } from '@/design/components/sentence/sentence-pieces';

const term = (text: string, key = 'k') => ({ text, term: key });
const split = (
  segments: Parameters<typeof sentencePieces>[0],
  language: 'ko' | 'en' | 'ja' = 'ko',
  showsTerms = true,
) =>
  sentencePieces(segments, { language, showsTerms }).map((piece) =>
    piece.kind === 'text' ? piece.text : [piece.before, piece.label, piece.after],
  );

test('한국어는 용어 앞뒤에 붙은 글자까지 한 덩어리로 묶습니다', () => {
  expect(split([{ text: '오늘은 (' }, term('식신'), { text: ')이 드는 날' }])).toEqual([
    '오늘은 ',
    ['(', '식신', ')이'],
    ' 드는 날',
  ]);
});

test("영어는 's와 문장부호까지 묶습니다", () => {
  const segments = [
    { text: 'The (' },
    term('Siksin'),
    { text: "'s) day, " },
    term('Jeonggwan'),
    { text: ', calm.' },
  ];
  expect(split(segments, 'en')).toEqual([
    'The ',
    ['(', 'Siksin', "'s)"],
    ' day, ',
    ['', 'Jeonggwan', ','],
    ' calm.',
  ]);
});

test('일본어는 용어 앞뒤에서 줄을 바꿀 수 있어 묶지 않습니다', () => {
  expect(split([{ text: '今日は' }, term('食神'), { text: 'の日' }], 'ja')).toEqual([
    '今日は',
    ['', '食神', ''],
    'の日',
  ]);
});

test('두 용어 사이의 글자는 앞 용어가 먼저 가져갑니다', () => {
  expect(split([term('식신'), { text: '와' }, term('정관')])).toEqual([
    ['', '식신', '와'],
    ['', '정관', ''],
  ]);
  expect(split([term('식신'), { text: '과 그리고 ' }, term('정관')])).toEqual([
    ['', '식신', '과'],
    ' 그리고 ',
    ['', '정관', ''],
  ]);
});

test('이어진 일반 조각은 합치고 빈 조각은 버립니다', () => {
  expect(split([{ text: '마음' }, { text: '' }, { text: '이 편안' }, term('')])).toEqual([
    '마음이 편안',
  ]);
  expect(split([])).toEqual([]);
});

test('용어를 칩으로 그리지 않으면 용어도 일반 글자입니다', () => {
  expect(split([{ text: '오늘은 ' }, term('식신'), { text: '이' }], 'ko', false)).toEqual([
    '오늘은 식신이',
  ]);
});
